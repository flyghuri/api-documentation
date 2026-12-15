import { Link } from 'react-router-dom'
import { JsonBlock } from '../components/CodeBlock'
import { Callout, Heading, Table, Text } from '../components/Text'
import { config } from '../config'

const metaData = { info: { timestamp: '2026-12-15T13:05:49.324712', apiVersion: 'v1', responseTime: '83.12ms' } }
const links = { documentation: 'https://documentation.flyghuri.com' }

export function Introduction() {
  return (
    <article>
      <h1>Introduction</h1>
      <p className="lead">The FlyGhuri API is a JSON API over HTTPS. This page covers what all endpoints have in common.</p>

      <Heading>Base URLs</Heading>
      {['Production', 'Sandbox'].map((name) => (
        <div className="code" key={name}>
          <div className="code-head"><span className="code-title">{name}</span></div>
          {/* Dummy text: blur can be removed with dev tools, so never put the real URL here. */}
          <pre><span className="blurred" aria-hidden="true">https://hidden-address.example/api</span><span className="sr-only">Hidden. Sent with your credentials.</span></pre>
        </div>
      ))}
      <Callout kind="info" title="Your base URLs come with your credentials">
        {`FlyGhuri sends you the base URLs when API access is enabled for your agency. In this documentation they are written as \`[BaseUrl]\`. To request access, email ${config.supportEmail}.`}
      </Callout>
      <p>All endpoint paths start with <code>/api/v1</code>.</p>

      <Heading>Common Headers</Heading>
      <Table head={['Header', 'Value', 'Required', 'Description']} rows={[
        ['Authorization', '`Bearer <accessToken>`', 'Yes', 'Access token from [Authentication](/get-started/authentication). Not needed for the token request itself.'],
        ['Content-Type', '`application/json`', 'With a body', 'Format of the request body.'],
      ]} />

      <Heading>Response Format</Heading>
      <p>Responses share the same outer structure. The result of the call is in <code>data</code>.</p>
      <JsonBlock title="Response" value={{ status: 'success', message: 'Booking retrieved successfully.', code: 200, data: {}, metaData, links }} />
      <Table head={['Field', 'Type', 'Description']} rows={[
        ['`status`', 'String', '`success` or `error`.'],
        ['`message`', 'String', 'Short description of the result.'],
        ['`code`', 'Integer', 'Same as the HTTP status code.'],
        ['`data`', 'Object | Array', 'The result. An empty array when there is an error.'],
        ['`errors`', 'Object', 'Details by field. Only present on some errors.'],
        ['`metaData.info`', 'Object', 'Server time, API version and response time.'],
      ]} />

      <Heading>Conventions</Heading>
      <ul>
        <li>Dates use <code>YYYY-MM-DD</code>.</li>
        <li>Airports and airlines use IATA codes, such as <code>DAC</code> and <code>BG</code>.</li>
        <li>Flight times are local to each airport. Durations are in minutes.</li>
        <li>Amounts are in your agency’s currency, which is included in each fare.</li>
      </ul>
    </article>
  )
}

export function BookingFlow() {
  const steps: [string, string, string][] = [
    ['Get a token', '/get-started/authentication', 'Request an access token and reuse it for 30 minutes.'],
    ['Search', '/flight/search', 'Send the route, date and passengers. Keep the `offerId` and `offerItemId` of the flight your customer picks.'],
    ['Price', '/flight/price', 'Confirm the fare with those two IDs. Booking is rejected if you skip this step.'],
    ['Book', '/booking/create', 'Send the traveler and contact details. Save the `bookingId`; the booking is now `ON_HOLD`.'],
    ['Reprice', '/booking/reprice', 'Optional, but recommended if time has passed since booking. Show your customer the new total if `priceChange` is `true`.'],
    ['Issue the ticket', '/ticketing/issue', 'Pay from `cash` or `credit`. The response contains the ticket numbers.'],
  ]
  return (
    <article>
      <h1>Booking Flow</h1>
      <p className="lead">A booking takes a fixed sequence of calls. Each step uses IDs returned by the one before it.</p>

      <Heading>From Search to Ticket</Heading>
      <ol className="steps">
        {steps.map(([title, to, text]) => (
          <li key={to}><Link to={to}>{title}</Link><p><Text>{text}</Text></p></li>
        ))}
      </ol>
      <Callout kind="info" title="Finish within 20 minutes">Search results expire 20 minutes after the search. Once the booking is on hold, the `ticketTimeLimit` of the booking applies instead.</Callout>

      <Heading>IDs You Need to Keep</Heading>
      <Table head={['ID', 'Returned by', 'Used for']} rows={[
        ['`offerId`', 'Flight Search', 'Price and book'],
        ['`offerItemId`', 'Flight Search', 'Price and book'],
        ['`bookingId`', 'Create Booking', 'Everything after booking'],
        ['`requestId`', 'Void and Refund', 'Support queries about that request'],
      ]} />

      <Heading>After Booking</Heading>
      <Table head={['You want to', 'Booking status', 'Use']} rows={[
        ['Cancel before ticketing', '`ON_HOLD`', '[Cancel Booking](/booking/cancel)'],
        ['Cancel a ticket shortly after issue', '`TICKETED`', '[Void Ticket](/ticketing/void)'],
        ['Return a ticket later', '`TICKETED`', '[Refund Ticket](/ticketing/refund)'],
        ['Handle some passengers separately', 'Any active booking', '[PNR Split](/booking/pnr-split)'],
      ]} />
    </article>
  )
}

export function Errors() {
  return (
    <article>
      <h1>Error Handling</h1>
      <p className="lead">Use the HTTP status code to decide what to do, and the message to find out why.</p>

      <Heading>HTTP Status Codes</Heading>
      <Table head={['Status', 'Meaning', 'What to do']} rows={[
        ['200', 'Success', 'Read `data`.'],
        ['400', 'The request was understood but cannot be completed', 'Read `message`. Do not retry without changing something.'],
        ['401', 'The token is missing, invalid or expired', 'Request a new token, then retry once.'],
        ['404', 'The booking or search was not found', 'Check the ID. Searches also expire.'],
        ['422', 'Validation failed', 'Fix the fields listed in `errors`.'],
        ['429', 'Too many requests', 'Wait for the time given in `errors.retry_after_seconds`.'],
        ['500', 'Unexpected server error', 'For booking and ticketing calls, check Get Booking before retrying.'],
      ]} />
      <Callout kind="warning" title="Do not retry booking or ticketing calls blindly">After a timeout or a 500 error the operation may still have succeeded. Call [Get Booking](/booking/get) first to avoid a duplicate.</Callout>

      <Heading>Error Examples</Heading>
      <Heading level={3}>Request Cannot Be Completed</Heading>
      <JsonBlock title="400" value={{ status: 'error', message: 'Please price this flight before booking.', code: 400, data: [], metaData, links }} />
      <Heading level={3}>Validation Error</Heading>
      <JsonBlock title="422" value={{ status: 'error', message: 'Validation Error', code: 422, errors: { infant: ['Number of infants cannot exceed number of adults'] }, data: [], metaData, links }} />
      <Heading level={3}>Expired Token</Heading>
      <p>Token errors on flight endpoints have only a <code>detail</code> field, without the usual outer structure.</p>
      <JsonBlock title="401" value={{ detail: 'Access token has expired.' }} />
      <Heading level={3}>Too Many Requests</Heading>
      <JsonBlock title="429" value={{ status: 'error', message: 'Too many requests. Please try again later.', code: 429, errors: { detail: 'Too many requests. Please try again later.', retry_after_seconds: 'Retry after 24 seconds' }, data: [], metaData, links }} />

      <Heading>Rate Limits</Heading>
      <p>Limits apply to each API user. The token endpoint is limited by IP address.</p>
      <Table head={['Endpoints', 'Limit']} rows={[
        ['Authentication', '3 per minute'],
        ['Flight Search and Flight Price, combined', '30 per minute'],
        ['Create Booking, Reprice, Cancel, PNR Split, Void and Refund, combined', '20 per minute'],
        ['Issue Ticket', '10 per minute'],
        ['Get Booking', '300 per minute'],
      ]} />
    </article>
  )
}

export function Codes() {
  return (
    <article>
      <h1>Codes &amp; Statuses</h1>
      <p className="lead">Values you will send and receive across the API.</p>

      <Heading>Passenger Types</Heading>
      <p>Age is calculated on the departure date of the first flight.</p>
      <Table head={['Code', 'Search field', 'Age']} rows={[
        ['`ADT`', '`adult`', '12 and over'],
        ['`CHD`', '`child`', '5 to 11'],
        ['`KID`', '`kid`', '2 to 4'],
        ['`INF`', '`infant`', 'Under 2'],
      ]} />

      <Heading>Booking Statuses</Heading>
      <Table head={['Status', 'Meaning']} rows={[
        ['`PENDING`', 'The booking is not confirmed yet.'],
        ['`ON_HOLD`', 'Reserved, waiting for the ticket to be issued.'],
        ['`TICKETED`', 'Tickets have been issued.'],
        ['`CANCELLED`', 'Cancelled.'],
        ['`VOIDED`', 'Tickets were voided.'],
        ['`REFUNDED`', 'Tickets were refunded.'],
        ['`REISSUED`', 'Tickets were reissued.'],
        ['`FAILED`', 'The booking could not be completed.'],
      ]} />

      <Heading>Payment Statuses</Heading>
      <Table head={['Status', 'Meaning']} rows={[
        ['`UNPAID`', 'No payment has been taken.'],
        ['`PAID`', 'Paid from your cash balance or credit limit.'],
        ['`REFUNDED`', 'The payment was returned.'],
      ]} />

      <Heading>Search Options</Heading>
      <Table head={['Field', 'Accepted values']} rows={[
        ['`tripType`', '`OneWay`, `RoundTrip`, `MultiCity`'],
        ['`class`', '`Economy`, `PremiumEconomy`, `Business`, `First`'],
        ['`fareType`', '`Regular`, `Student`, `Senior`'],
      ]} />
      <p>Bookings return <code>tripType</code> and <code>cabinClass</code> in a display format, such as <code>ONE WAY</code> and <code>ECONOMY</code>.</p>
    </article>
  )
}

export const NotFound = () => (
  <article>
    <h1>Page not found</h1>
    <p className="lead">This page does not exist or has moved.</p>
    <p><Link to="/">Go to the welcome page</Link></p>
  </article>
)
