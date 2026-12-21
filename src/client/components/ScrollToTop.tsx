import { useLayoutEffect } from 'react'
import { useNavigationType } from 'react-router'

/**
 * The router keeps the window's scroll offset across pages. Key this by
 * pathname so it mounts afresh on each page. Back and forward (POP) are left
 * alone so the browser can restore where the visitor was.
 */
const ScrollToTop: React.FC = () => {
  const navigation = useNavigationType()

  useLayoutEffect(() => {
    if (navigation !== 'POP') window.scrollTo(0, 0)
  }, [navigation])

  return null
}

export default ScrollToTop
