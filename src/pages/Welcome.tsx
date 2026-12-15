import { Link } from 'react-router-dom'
import { CodeBlock } from '../components/CodeBlock'
import { config } from '../config'
import { endpoints } from '../data/endpoints'
import examples from '../data/examples.json'
import { buildSnippets } from '../lib/snippets'
import { nav } from '../nav'

const sample = buildSnippets({
  method: 'POST',
  path: examples.search.path,
  auth: true,
  body: { tripType: 'OneWay', adult: 1, itineraries: [{ origin: 'DAC', destination: 'DXB', date: '2026-12-18' }] },
}).filter((tab) => tab.label !== 'JSON')

const intros: Record<string, string> = {
  'Flight APIs': 'Find live fares and confirm the price.',
  'Booking APIs': 'Hold a booking, then manage it.',
  'Ticketing APIs': 'Issue tickets, void them or refund them.',
}

const steps = [
  ['Get your credentials', 'Ask FlyGhuri to enable API access for your agency.', '/get-started/introduction'],
  ['Request an access token', 'Exchange your credentials for a 30-minute token.', '/get-started/authentication'],
  ['Make your first booking', 'Search, price, book and issue, one call at a time.', '/get-started/booking-flow'],
]

export function Welcome() {
  return (
    <div className="home">
      <section className="hero">
        <div>
          <h1>Build flight booking into your product</h1>
          <p>Search, book, ticket and manage flights from your own application with the FlyGhuri API.</p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/get-started/booking-flow">Get started</Link>
            <Link className="button" to="/flight/search">API reference</Link>
          </div>
        </div>
        <CodeBlock title="Search flights" tabs={sample} />
      </section>

      <section>
        <h2>Start here</h2>
        <ol className="start">
          {steps.map(([title, text, to]) => (
            <li key={to}><Link to={to}><strong>{title}</strong><span>{text}</span></Link></li>
          ))}
        </ol>
      </section>

      <section>
        <h2>Endpoints</h2>
        <div className="groups">
          {nav.filter((group) => intros[group.title]).map((group) => (
            <div key={group.title}>
              <h3>{group.title}</h3>
              <p>{intros[group.title]}</p>
              <ul>
                {group.items.map((item) => {
                  const { method } = examples[endpoints[item.endpoint!].id as keyof typeof examples]
                  return (
                    <li key={item.path}>
                      <Link to={item.path}>{item.title}<span className={`verb verb-${method.toLowerCase()}`}>{method}</span></Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <p className="help">
        Need help? Email <a href={`mailto:${config.supportEmail}`}>{config.supportEmail}</a> or call{' '}
        <a href={`tel:${config.supportPhone}`}>{config.supportPhone}</a>.
      </p>
    </div>
  )
}
