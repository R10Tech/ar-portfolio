import { Splash } from './Splash'
import { Header } from './Header'
import { About } from './pages/About'
import { Contact } from './pages/Contact'
import { Home } from './pages/Home'
import { Work } from './pages/Work'
import { usePath } from './router'

export function App() {
  const path = usePath().replace(/\/+$/, '') || '/'
  return (
    <>
      <style>{'@keyframes pageIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}a:focus-visible{outline:2px solid #e3192b;outline-offset:3px}@media (max-width:760px){.stack{grid-template-columns:1fr !important;gap:20px !important}.hdr{padding:14px 16px !important;font-size:11px !important}}'}</style>
      <Splash />
      <Header />
      {path === '/work' ? <Work /> : path === '/about' ? <About /> : path === '/contact' ? <Contact /> : <Home />}
    </>
  )
}
