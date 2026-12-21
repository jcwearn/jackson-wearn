/**
 * Tells a search or traffic pitch from a message worth reading. The page and the Worker share it,
 * so a script that never opens the page is judged the same way.
 *
 * A rule counts once however often it matches, and no rule alone reaches UNSURE. The weights and
 * thresholds were measured together, so a new wording needs the rules rescored against real
 * messages as well as pitches.
 */
const UNSURE = 5
const PITCH = 8
// Characters weighed, which bounds the time a hostile message can cost.
const LIMIT = 5000

export type Verdict = 'fine' | 'unsure' | 'pitch'

type Sign = readonly [name: string, weight: number, pattern: RegExp]

// Text is lower case, one space between words, plain quotes.
// prettier-ignore
const RULES: readonly Sign[] = [
  // What is being sold: named outright.
  ['seo', 3, /\bs[. ]?e[. ]?o\b|search engine opti|\bppc\b|google ads|ad spend|optimi[sz](e|ed|ing) your (web ?site|site)|search ads?\b|search advertising/],
  ['links', 4, /\bback-? ?links?\b|\bdo-?follow\b|guest (post|article|blog)|(sponsored|paid) (post|article|link)s?\b|guest (blogging|content)|link (exchange|insertion|building)|\b(da|dr) ?\d\d|domain authority/],
  ['rankings', 3, /(first|1st|top) page|page (one|1)\b|(your|you|website|site)\b.{0,40}\brank(s|ing|ings)?\b|\brank(ing|ings)? (your|you|sites?|websites?)|top (position|rankings?|spot)|google (core )?update|map pack|(significant|any|no|poor|low) rankings?|rank(ing)? your|(google |local )maps? ranking|(boost|improve|increase) \w+ (search|google|local)|search engine results|(back|last) pages? of google/],
  // What is being sold: hinted at.
  ['seen', 3, /(top|first) (search )?result\b|(customers|people|buyers|visitors) (see|find|choose|call) (first|before)|\b(be|get|getting|gets|got|appear|appears|come|comes|comes up|show|shows|showing|showing up|place you|noticed|found|chosen) (you |your \w+ |businesses |noticed |up |seen )*(first|online|on top|at the( very)? top|above|on google|in search)\b|top of (the )?(search|results|google)|(first|before) (thing|one|every|anyone)\b.{0,60}\b(search(ed|es|ing)?|look(s|ed|ing)? (for|up))\b|eyes on (it|your)|(can't|not|never) (be |being |get )?(found|showing up|show up|appear)|ai (assistant |chat ?bot )?recommendations|(named|recommended|mentioned) (by|in) (ai\b|chatgpt)/],
  ['visibility', 3, /(online|web|search|digital|local) (visibility|presence|exposure|reach)|your ([\w']+ )?visibility\b|(boost|increas|improv|more|better|get|need|gain)\w* (\w+ ){0,2}(visibility|exposure)|the visibility|get noticed|lost in the (\w+ )?(noise|sea)|invisible (to|on|online)/],
  ['traffic', 3, /(more|right|real|human|targeted|organic|web|website|number of|qualified) (\w+ )?(traffic|visitors?|visits|leads)\b|visitors? (straight )?to your|traffic (and|to) |(web ?site|site|lost|dormant|foot|quality|google|ad|forgotten|your)('s)? (\w+ )?traffic\b|visitors sold|pay[- ]per[- ]lead|(quality|qualified) leads|traffic (back|around|dials)|(more|real|targeted) customers|start seeing (visitors|traffic)/],
  ['keywords', 2, /\bkey ?words?\b|search (terms?|phrases?)|(choose|pick) (the|your) (words|phrases|terms)|(searched|searching|looking|looked) for (your|what you)/],
  ['link-trade', 4, /(add|place|insert|publish|put) .{0,40}\blink\b|link back to|publish an? (\w+ )?(article|post) on your|we pay \$\d+|(price|cost|rates?) (for|of|per) (a|an|each|the)? ?(\w+ )?(post|link)/],
  // An offer made to the reader.
  ['we-do', 2, /\b(we|i|our (team|service|experts?|company|agency|packages?|techniques|job|clients)) ?(can |will |'ll |could |would |also )?(help|get|place|put|bring|drive|double|offer|provide|speciali[sz]e|optimi[sz]e|fix|take care|make|makes|rank|run|sell|are a|do the rest|is|see|start|offering|specializing)\b|\bwe (are )?offering|(is|are) our (job|business|specialty)|get our services|our (seo )?services?\b|that's (exactly )?what we do|with our service|\b(my|our) (\w+ ){0,3}(services?|packages?|links|banners?|method|solution|tool|software|platform|experts)\b|(we('re| are)|i'm|i am) offering|\bi (sell|offer|specialize|represent|have a (service|method|special))\b|(we|i) (specialize|might have|think we)|my company|\bwe can (increase|boost|grow) your\b/],
  ['your-site', 1, /\byour (own )?(web ?site|site|business|company|brand|listing|rankings?|competitors|product|traffic|industry)\b|sites? like yours/],
  ['found-you', 1, /(came|come) across your|(web ?site|site|page|blog) owner|webmaster|(saw|see|seen|been checking out|analyzing) your (\w+ )?(web ?site|site|blog)/],
  ['price', 2, /(\$ ?\d|\d+ ?(dollars|usd))|per (month|post|link|thousand)\b|% (off|discount|cheaper)|limited[- ]time|act now|(special|introductory|competitive|low) (offer|price|pricing|discount)|\bdiscount|very cheap|\d ?\/ ?(month|mo)\b/],
  ['problem', 2, /(found|reviewing|reviewed|looking at|looked at|noticed|visited|checked|studying|surfing|went through|gone through) (\w+ )?(through )?your (web ?site|site|web ?listing)\b.{0,160}\b(rank|google|error|issue|traffic|seo|page \d|visib|search)/],
  // How a cold pitch closes.
  ['may-i-send', 2, /could i interest you|(can|could|may|shall|should|would you like me to|like me to) ?(i )?(show|send|share|prepare|check|put together|tell) (you|it|over|which|a|some|together)?|want me to|want to see (where|how)|reply (yes|and)|(whatsapp|call|text|email) (me|us) for|will get you details|(would|do) you like (a|to see) (free|some|quick)|let me know if you want|interested in a (short|quick) call|do you have \d+ minutes|quick chat|would you be open to|(interested|like) (in|to) (learn|hear|discuss|know)|are you interested|be interested in|want to know how|(schedule|set up) a (call|consultation|time)|discuss (this |the |our |my )?(further|details|potential)|contact (with )?(me|us)\b|reply to this|might have (just the thing|a way|some)|have you (considered|thought about) (looking into |using |investing in |trying )?(seo|search|ppc)\b/],
  ['too-easy', 2, /(within|under|in|less than) (\w+ )?(a|one|24|48|\d+) ?-?(day|days|hours|hrs|weeks?)\b|no (long |hidden )?(contracts?|setup|costs?|obligation)|guarantee|or you don't pay|only pay for|free (audit|report|analysis|check|seo|trial)|(starts?|starting|start) (at|from) \$|from \$\d+|white hat|affordable (price|digital|seo)|monthly reports?/],
]

// A pitch needs a subject and a sales move. Either alone is somebody talking about search, or
// selling something else.
const SUBJECT = new Set([
  'seo',
  'links',
  'rankings',
  'seen',
  'visibility',
  'traffic',
  'keywords',
  'link-trade',
])
const MOVE = new Set(['links', 'link-trade', 'we-do', 'price', 'may-i-send', 'too-easy', 'problem'])

// What a pitch hardly ever says and a real message about the same subject does.
// prettier-ignore
const PERSONAL: readonly Sign[] = [
  ['hiring', -4, /\b(hiring|recruiter|recruiting|job description|salary|staff engineer|senior (\w+ )?engineers?|contract (role|work)|freelance (work|developer)|remote|consult(ing|ation|ancy) session|\$\d+\/hour|offer you a job|join (our|the|my) team|(an|the) engineer like you|backend (engineer|developer|engineering)|freelancer?|speaker|(i|we|(my|our) (team|company|agency|client))('m|'re|'d|'s)?( (am|are|is|have|has|been|do|would|could|also|currently|actively|now|really|still|urgently))* ((looking|hiring|searching) for|wants?|needs?) (a|an|another) ([\w-]+ ){0,3}(developer|engineer|programmer|architect|contractor)|the pay is \$|an opening (for|on) (a |an |our |my )([\w-]+ ){0,3}(developer|engineer|programmer|architect|lead|team)|open (role|position)|(a|the) role (on|at|with) (our|my))\b/],
  ['about-you', -3, /\b(your (experience|expertise|skills|projects?|profile|portfolio|pages|resume|readme|background|github|work (on|at)|time at|talk|config|post on)|you (built|wrote|mentioned|integrated|made)|did you|do you (know|do) (someone|freelance|of|anyone)|how did you|how do you|how you|you (mention|optimi[sz]e|handled|approach|scaled?)|we met)\b/],
  ['asks-help', -4, /\b((help|helping|assist|assisting|give|giving) me|(share|give) (some|any|your) (\w+ )?(tips|advice|insights?|pointers)|any (\w+ )?(tips|advice|insights?|pointers|ideas)|(my|our) (own|personal) (\w+ )?(web ?site|site|project|blog)|(improve|grow|boost|increase|optimi[sz]e) (my|our)|(my|our) ([\w]+ )?(web ?site|site|shop|page|blog)'s|i('ve| have) been trying|(with|fix|update|updating|build|on|at|why) (my|our) (\w+ )?(web ?site|site|shop|api|store)|(my|our) (\w+ )?(web ?site|site|shop) (is|isn't|does|doesn't|never|gets|keeps|won't|has been)|for my (business|store|shop)|need (someone|help|a developer)|have a budget|we could pay|(my|our) budget (is|of)|(i|we)('d| would)? (want|need|like|love) (a|an) (\w+ )?(web ?site|site|online store))\b/],
  // Wording a seller can borrow as easily: it takes no points off, so it can only make the form ask.
  ['may-need', 0, /\b(and|but|also) (want|need|would like|'d like)s? (a|an) ([\w-]+ ){0,3}(web ?site|site|online store|developer|engineer|programmer|architect|contractor)\b|\bthe pay is (about|around)\b/],
]

const plain = (text: string) =>
  text
    .slice(0, LIMIT)
    .normalize('NFKC')
    .replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .toLowerCase()

/**
 * `subject` is the one the form or the mail carries, already cut to length, so it cannot push the
 * message past LIMIT. The name is left out: Seo is also a surname.
 */
export function weigh(message: string, subject = '') {
  const text = plain(`${subject}\n${message}`)
  const hits = [...RULES, ...PERSONAL].filter(([, , pattern]) => pattern.test(text))
  const score = hits.reduce((sum, [, weight]) => sum + weight, 0)
  const signs = hits.map(([name]) => name)
  const selling = signs.some((s) => SUBJECT.has(s)) && signs.some((s) => MOVE.has(s))
  // Anything a real person would say keeps the way through open, however high the rest adds up.
  const personal = PERSONAL.some(([name]) => signs.includes(name))
  const verdict: Verdict =
    !selling || score < UNSURE ? 'fine' : score >= PITCH && !personal ? 'pitch' : 'unsure'
  return { score, signs, verdict }
}
