import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { pages } from './nav'
import { EndpointPage } from './pages/EndpointPage'
import { BookingFlow, Codes, Errors, Introduction, NotFound } from './pages/guides'
import { Welcome } from './pages/Welcome'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Welcome />} />
          <Route path="/get-started/introduction" element={<Introduction />} />
          <Route path="/get-started/booking-flow" element={<BookingFlow />} />
          <Route path="/reference/errors" element={<Errors />} />
          <Route path="/reference/codes" element={<Codes />} />
          {pages.map(({ path, endpoint }) =>
            endpoint && <Route key={path} path={path} element={<EndpointPage key={path} id={endpoint} />} />,
          )}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
