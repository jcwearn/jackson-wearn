import React from 'react'
import Layout from './components/Layout'

// There is no route table: every URL is the same desktop, and the path only
// decides which window is in front (see DesktopContext and apps.ts).
const App: React.FC = () => <Layout />

export default App
