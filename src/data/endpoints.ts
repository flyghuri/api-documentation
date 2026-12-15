import type { Endpoint, Field, Json } from './types'

const bookingIdParam: Field = {
  name: 'bookingId',
  type: 'String',
  required: 'Yes',
  description: 'Booking ID returned by [Create Booking](/booking/create), for example `FGB-0000000001`.',
}

const offerParams: Field[] = [
  { name: 'offerId', type: 'UUID', required: 'Yes', description: '`offerId` of the chosen flight in the search response.' },
  { name: 'offerItemId', type: 'String', required: 'Yes', description: '`offerItemId` of the same flight.' },
]

const passengersField = (action: string): Field => ({
  name: 'passengers',
  type: 'Array<String>',
  required: 'No',
  description: `Names of the passengers to ${action}, as \`TITLE FIRSTNAME LASTNAME\`. Leave it out to ${action} every passenger on the booking.`,
})

const requestFields: Field[] = [
  { name: 'bookingId', type: 'String', description: 'The booking the request applies to.' },
  { name: 'requestId', type: 'String', description: 'Reference for this request. Keep it for support queries.' },
  { name: 'status', type: 'String', description: '`PENDING` while the request is being processed.' },
]

const bookingNotFound = { status: 404, message: 'Booking not found: {bookingId}', meaning: 'The ID is wrong, or the booking belongs to another agency.' }
const passengerNotFound = { status: 400, message: 'Passenger not found on this booking: {name}', meaning: 'The name does not match a traveler. Use the title, first name and last name returned by Get Booking.' }

const envelope = (message: string, data: Json): Json => ({
  status: 'success',
  message,
  code: 200,
  data,
  metaData: { info: { timestamp: '2026-12-15T13:17:56.570235', apiVersion: 'v1', responseTime: '2.41s' } },
  links: { documentation: 'https://documentation.flyghuri.com' },
})

export const endpoints: Record<string, Endpoint> = {
  auth: {
    id: 'auth-token',
    title: 'Authentication',
    public: true,
    overview: [
      'Exchange your account credentials and API key for an access token. Send that token as a Bearer token with every flight request.',
      'A token is valid for **30 minutes**. Cache it and reuse it until it expires instead of requesting a new one for each call.',
    ],
    notes: [
      {
        kind: 'warning',
        title: 'Keep credentials on your server',
        text: 'Never put your password, API key or access token in a browser, a mobile app or a public repository.',
      },
    ],
    body: [
      { name: 'email', type: 'String', required: 'Yes', description: 'Email address of your API-enabled agency user.' },
      { name: 'password', type: 'String', required: 'Yes', description: 'Password of that user.' },
      { name: 'api_key', type: 'String', required: 'Yes', description: 'API key issued to that user. Starts with `fgk_`.' },
    ],
    responseFields: [
      {
        fields: [
          { name: 'accessToken', type: 'String', description: 'Token to send as `Authorization: Bearer <accessToken>`. Starts with `fgt_`.' },
          { name: 'tokenType', type: 'String', description: 'Always `Bearer`.' },
          { name: 'expiresIn', type: 'DateTime', description: 'The **date and time** at which the token expires, not a number of seconds.' },
        ],
      },
    ],
    errors: [
      { status: 401, message: 'Invalid credentials.', meaning: 'The email or password is wrong.' },
      { status: 401, message: 'Invalid api key.', meaning: 'The key is wrong, inactive, or belongs to a different user.' },
      { status: 401, message: 'Your account has not been verified.', meaning: 'Verify the account before using the API.' },
      { status: 401, message: 'API access is not enabled for your client.', meaning: 'Contact support to enable API access.' },
      { status: 401, message: 'IP address is not allowed for your client.', meaning: 'In production, requests must come from an IP address registered for your agency.' },
      { status: 422, message: 'This field is required.', meaning: '`email`, `password` or `api_key` is missing.', fields: { api_key: ['This field is required.'] } },
    ],
    rateLimit: '3 requests per minute',
  },

  search: {
    id: 'search',
    title: 'Flight Search API',
    overview: [
      'Search available flights by route, date, cabin and passenger mix. One-way, round-trip and multi-city journeys are supported.',
      'Each flight in the response has an `offerId` and an `offerItemId`. Pass both to [Flight Price](/flight/price) to continue.',
    ],
    notes: [
      { kind: 'info', title: 'Offers are short-lived', text: 'Search results expire 20 minutes after the search. Run a new search if the customer takes longer.' },
    ],
    body: [
      { name: 'tripType', type: 'String', required: 'No', description: '`OneWay` (default), `RoundTrip` or `MultiCity`.' },
      { name: 'adult', type: 'Integer', required: 'No', description: 'Adults, age 12 and over. 1 to 9, default `1`.' },
      { name: 'child', type: 'Integer', required: 'No', description: 'Children, age 5 to 11. Default `0`.' },
      { name: 'kid', type: 'Integer', required: 'No', description: 'Kids, age 2 to 4. Default `0`.' },
      { name: 'infant', type: 'Integer', required: 'No', description: 'Infants, under 2. Cannot exceed the number of adults. Default `0`.' },
      { name: 'class', type: 'String', required: 'No', description: '`Economy` (default), `PremiumEconomy`, `Business` or `First`.' },
      { name: 'fareType', type: 'String', required: 'No', description: '`Regular` (default), `Student` or `Senior`.' },
      { name: 'preferredAirlines', type: 'Array<String>', required: 'No', description: 'Two-letter airline codes, for example `["BG", "EK"]`.' },
      { name: 'itineraries', type: 'Array<Object>', required: 'Yes', description: 'One entry for `OneWay`, two for `RoundTrip`, two or more for `MultiCity`.' },
    ],
    bodyTables: [
      {
        title: 'Itinerary Object',
        fields: [
          { name: 'origin', type: 'String', required: 'Yes', description: 'Three-letter IATA airport code.' },
          { name: 'destination', type: 'String', required: 'Yes', description: 'Three-letter IATA airport code.' },
          { name: 'date', type: 'Date', required: 'Yes', description: 'Departure date as `YYYY-MM-DD`. Cannot be in the past.' },
        ],
      },
    ],
    responseFields: [
      {
        fields: [
          { name: 'count', type: 'Integer', description: 'Number of flights returned.' },
          { name: 'flights[].offerId', type: 'UUID', description: 'Identifies the search. Required for pricing and booking.' },
          { name: 'flights[].offerItemId', type: 'String', description: 'Identifies this flight within the search. Required for pricing and booking.' },
          { name: 'flights[].isRefundable', type: 'Boolean', description: 'Whether the fare is refundable.' },
          { name: 'flights[].legs', type: 'Array', description: 'One leg per itinerary, each with its `transits` and flight `segments`.' },
          { name: 'flights[].legs[].segments[].flightTime', type: 'Integer', description: 'Flight duration in minutes.' },
          { name: 'flights[].legs[].segments[].baggage', type: 'Array', description: 'Checked and carry-on allowance for each passenger type.' },
          { name: 'flights[].passengerFares', type: 'Array', description: 'Fare for **one** passenger of each type.' },
          { name: 'flights[].totalFare', type: 'Object', description: 'Fare for the whole party. `totalAmount` is the amount payable.' },
          { name: 'flights[].brandedFares', type: 'Array', description: 'Alternative fare families, when the airline offers them.' },
        ],
      },
    ],
    errors: [
      { status: 422, message: 'Total number of passengers cannot exceed 9', meaning: 'Adults, children, kids and infants are counted together.', fields: { non_field_errors: ['Total number of passengers cannot exceed 9'] } },
      { status: 422, message: 'Number of infants cannot exceed number of adults', meaning: 'Each infant must travel with an adult.', fields: { infant: ['Number of infants cannot exceed number of adults'] } },
      { status: 422, message: 'Departure date cannot be in the past', meaning: 'Check `itineraries[].date`.', fields: { itineraries: [{ date: ['Departure date cannot be in the past'] }] } },
      { status: 422, message: 'Round trip return must reverse the outbound route', meaning: 'Use `MultiCity` if the return route is different.', fields: { itineraries: ['Round trip return must reverse the outbound route'] } },
    ],
    rateLimit: '30 requests per minute, shared with Flight Price',
  },

  price: {
    id: 'price',
    title: 'Flight Price API',
    overview: [
      'Confirm the current fare, taxes and baggage for a flight from the search results.',
      'This step is **required**: a flight can only be booked after it has been priced.',
    ],
    pathParams: offerParams,
    noBody: 'No request body is needed.',
    responseFields: [
      {
        fields: [
          { name: 'offerId / offerItemId', type: 'String', description: 'Use these in the [Create Booking](/booking/create) request.' },
          { name: 'isRefundable', type: 'Boolean', description: 'Whether the fare is refundable.' },
          { name: 'legs', type: 'Array', description: 'Confirmed journey, with segments and baggage.' },
          { name: 'passengerFares', type: 'Array', description: 'Fare for one passenger of each type, with an itemized `taxes` list.' },
          { name: 'totalFare', type: 'Object', description: 'Fare for the whole party.' },
        ],
      },
      {
        title: 'Fare Object',
        fields: [
          { name: 'currencyCode', type: 'String', description: 'Currency of all amounts, for example `BDT`.' },
          { name: 'baseFareAmount', type: 'Number', description: 'Fare before taxes.' },
          { name: 'taxAmount', type: 'Number', description: 'Total taxes and fees.' },
          { name: 'commissionAmount', type: 'Number', description: 'Your commission, already deducted from `totalAmount`.' },
          { name: 'ait', type: 'Number', description: 'Advance income tax.' },
          { name: 'totalAmount', type: 'Number', description: 'Amount payable: base fare + tax − commission + AIT. Rounding can cause a difference of 1.' },
        ],
      },
    ],
    errors: [
      { status: 400, message: 'Invalid searchId.', meaning: '`offerId` is not a valid UUID.' },
      { status: 400, message: 'Flight not found with the given sequenceCode in filtered results.', meaning: '`offerItemId` does not belong to this search.' },
      { status: 404, message: 'Search not found or expired.', meaning: 'Run the search again.' },
    ],
    rateLimit: '30 requests per minute, shared with Flight Search',
  },

  book: {
    id: 'book',
    title: 'Create Booking API',
    overview: [
      'Reserve a priced flight and create a PNR. The booking is created with status `ON_HOLD` and payment status `UNPAID`; nothing is charged until you [issue the ticket](/ticketing/issue).',
    ],
    notes: [
      { kind: 'info', title: 'Price the flight first', text: 'Call Flight Price with the same `offerId` and `offerItemId` immediately before booking. Each search can be booked only once.' },
    ],
    pathParams: offerParams,
    body: [
      { name: 'travelers', type: 'Array<Object>', required: 'Yes', description: 'One object per passenger. Must include at least one adult and match the passenger mix you searched for.' },
      { name: 'contact', type: 'Object', required: 'Yes', description: 'Contact details for the booking.' },
      { name: 'remarks', type: 'String', required: 'No', description: 'Free-text note.' },
    ],
    bodyTables: [
      {
        title: 'Traveler Object',
        fields: [
          { name: 'title', type: 'String', required: 'Yes', description: 'For example `MR`.' },
          { name: 'firstName', type: 'String', required: 'No', description: 'Given name as shown on the passport. Omit only if the passport has none.' },
          { name: 'lastName', type: 'String', required: 'Yes', description: 'Surname as shown on the passport.' },
          { name: 'gender', type: 'String', required: 'Yes', description: '`MALE` or `FEMALE`.' },
          { name: 'dateOfBirth', type: 'Date', required: 'Yes', description: '`YYYY-MM-DD`. Must match the traveler type on the departure date.' },
          { name: 'nationality', type: 'String', required: 'Yes', description: 'Two-letter country code, for example `BD`.' },
          { name: 'travelerType', type: 'String', required: 'Yes', description: '`ADT`, `CHD`, `KID` or `INF`. See [passenger types](/reference/codes#passenger-types).' },
          { name: 'passportNumber', type: 'String', required: 'No', description: 'Provide it whenever the airline or destination requires a passport.' },
          { name: 'passportExpiryDate', type: 'Date', required: 'No', description: '`YYYY-MM-DD`.' },
        ],
      },
      {
        title: 'Contact Object',
        fields: [
          { name: 'email', type: 'String', required: 'Yes', description: 'Contact email address.' },
          { name: 'phoneCode', type: 'String', required: 'Yes', description: 'Country calling code without `+`, for example `880`.' },
          { name: 'phoneNumber', type: 'String', required: 'Yes', description: 'Phone number, up to 15 characters.' },
        ],
      },
    ],
    responseFields: [
      {
        fields: [
          { name: 'bookingId', type: 'String', description: 'Use this ID for every later operation on the booking.' },
          { name: 'status', type: 'String', description: '`ON_HOLD` after a successful booking. See [booking statuses](/reference/codes#booking-statuses).' },
          { name: 'paymentStatus', type: 'String', description: '`UNPAID` until the ticket is issued.' },
          { name: 'pnr', type: 'String', description: 'Reservation code.' },
          { name: 'airlinePnr', type: 'String | null', description: 'The airline’s own reservation code, when available.' },
          { name: 'ticketTimeLimit', type: 'DateTime | null', description: 'Issue the ticket before this time. It can be `null` right after booking, so check [Get Booking](/booking/get) again.' },
          { name: 'totalFare', type: 'Object', description: 'Fare for the whole party.' },
          { name: 'travelers', type: 'Array', description: 'Passengers. `ticketNumber` is `null` until ticketing.' },
        ],
      },
    ],
    errors: [
      { status: 400, message: 'Please price this flight before booking.', meaning: 'Call Flight Price for this exact offer first.' },
      { status: 400, message: 'A booking already exists for this search. Booking ID: {bookingId}', meaning: 'Use the existing booking, or run a new search.' },
      { status: 400, message: 'You cannot book for the same traveler ({name}) more than once', meaning: 'Two travelers have the same first and last name.' },
      { status: 400, message: 'Cannot book: {name} already has an active booking for this flight on {date}', meaning: 'Duplicate bookings are blocked.' },
      { status: 400, message: 'Child traveler must be between 5 and 11 years old.', meaning: 'Similar messages exist for the other traveler types.' },
      { status: 404, message: 'Search not found or expired.', meaning: 'Run the search and price calls again.' },
      { status: 422, message: 'At least one adult (ADT) traveler is required', meaning: 'Add an adult to `travelers`.', fields: { travelers: ['At least one adult (ADT) traveler is required'] } },
    ],
    rateLimit: '20 requests per minute, shared by all booking operations',
  },

  getBooking: {
    id: 'get-booking',
    title: 'Get Booking API',
    overview: ['Retrieve the current state of a booking: status, PNR, journey, fares, travelers and ticket numbers.'],
    pathParams: [bookingIdParam],
    responseFields: [
      {
        fields: [
          { name: 'status', type: 'String', description: 'See [booking statuses](/reference/codes#booking-statuses).' },
          { name: 'paymentStatus', type: 'String', description: 'See [payment statuses](/reference/codes#payment-statuses).' },
          { name: 'pnr / airlinePnr', type: 'String | null', description: 'Reservation codes.' },
          { name: 'ticketTimeLimit', type: 'DateTime | null', description: 'Deadline for issuing the ticket.' },
          { name: 'ticketIssueDate', type: 'DateTime | null', description: 'When the ticket was issued.' },
          { name: 'legs', type: 'Array', description: 'Journey with its segments.' },
          { name: 'passengerFares', type: 'Array', description: 'Fare for one passenger of each type.' },
          { name: 'totalFare', type: 'Object', description: 'Fare for the whole party.' },
          { name: 'travelers[].ticketNumber', type: 'String | null', description: 'E-ticket number, once issued.' },
          { name: 'travelers[].ssr', type: 'Array', description: 'Baggage, meals and seats for each route.' },
        ],
      },
    ],
    notes: [
      {
        kind: 'info',
        title: 'Some names differ from the price response',
        text: 'Booking fares use `currency`, `commission` and `passengerType`. Search and price use `currencyCode`, `commissionAmount` and `passengerTypeCode`.',
      },
    ],
    errors: [bookingNotFound],
    rateLimit: '300 requests per minute',
  },

  reprice: {
    id: 'reprice',
    title: 'Reprice API',
    overview: ['Check the latest fare for a booking that is on hold. Use it before ticketing, or when ticketing fails with `Price Changed!`.'],
    notes: [
      {
        kind: 'warning',
        title: 'A new price is applied automatically',
        text: 'If the fare has changed, the booking is updated to the new fare and `priceChange` is `true`. Show the new total to your customer before you issue the ticket.',
      },
    ],
    pathParams: [bookingIdParam],
    noBody: 'No request body is needed.',
    responseFields: [
      {
        fields: [
          { name: 'bookingId', type: 'String', description: 'The repriced booking.' },
          { name: 'priceChange', type: 'Boolean', description: '`true` if the fare changed and was updated.' },
          { name: 'passengerFares', type: 'Array', description: 'Current fare for one passenger of each type.' },
          { name: 'totalFare', type: 'Object', description: 'Current fare for the whole party.' },
        ],
      },
    ],
    errors: [
      { status: 400, message: 'Booking cannot be repriced. Booking status {status}', meaning: 'Only `ON_HOLD` bookings can be repriced.' },
      bookingNotFound,
    ],
    rateLimit: '20 requests per minute, shared by all booking operations',
  },

  cancel: {
    id: 'cancel',
    title: 'Cancel Booking API',
    overview: [
      'Cancel a booking that has not been ticketed and release the seats.',
      'For a ticketed booking, use [Void Ticket](/ticketing/void) or [Refund Ticket](/ticketing/refund) instead.',
    ],
    pathParams: [bookingIdParam],
    noBody: 'No request body is needed.',
    responseFields: [{ fields: [{ name: 'status', type: 'String', description: '`CANCELLED` when the booking has been cancelled.' }] }],
    errors: [
      { status: 400, message: 'Only pending booking is allowed', meaning: 'The booking is already ticketed, cancelled or closed.' },
      bookingNotFound,
    ],
    rateLimit: '20 requests per minute, shared by all booking operations',
  },

  split: {
    id: 'pnr-split',
    title: 'PNR Split API',
    overview: [
      'Move one or more passengers out of a booking into a new booking with its own PNR. This lets you manage those passengers separately.',
    ],
    notes: [
      { kind: 'info', title: 'Two bookings after a split', text: 'The passengers you name move to the new `bookingId`. Everyone else stays on `motherBookingId`.' },
    ],
    pathParams: [bookingIdParam],
    body: [
      { name: 'passengers', type: 'Array<String>', required: 'Yes', description: 'Names of the passengers to move, as `TITLE FIRSTNAME LASTNAME`. At least one passenger must stay on the original booking.' },
    ],
    responseFields: [
      {
        fields: [
          { name: 'motherBookingId', type: 'String', description: 'The original booking.' },
          { name: 'motherPnr', type: 'String', description: 'PNR of the original booking.' },
          { name: 'bookingId', type: 'String', description: 'The new booking.' },
          { name: 'pnr', type: 'String', description: 'PNR of the new booking.' },
          { name: 'travelers', type: 'Array', description: 'Passengers on the new booking.' },
        ],
      },
    ],
    errors: [
      { status: 400, message: 'Cannot split all travelers from the PNR.', meaning: 'Leave at least one passenger on the original booking.' },
      passengerNotFound,
      { status: 400, message: 'PNR is not split', meaning: 'The airline did not complete the split. Check the booking before retrying.' },
      bookingNotFound,
      { status: 422, message: 'This field is required.', meaning: '`passengers` is missing.', fields: { passengers: ['This field is required.'] } },
    ],
    rateLimit: '20 requests per minute, shared by all booking operations',
  },

  issue: {
    id: 'ticket-issue',
    title: 'Issue Ticket API',
    overview: ['Pay for a booking that is on hold and issue its e-tickets. The response lists every traveler with a `ticketNumber`.'],
    notes: [
      {
        kind: 'warning',
        title: 'This call charges your account',
        text: 'Issuing can take 20 seconds or more, so use a generous timeout. If the request times out, call [Get Booking](/booking/get) to check the status before you try again.',
      },
    ],
    pathParams: [bookingIdParam],
    body: [
      { name: 'pay_from', type: 'String', required: 'Yes', description: '`cash` to use your cash balance, or `credit` to use your credit limit.' },
    ],
    responseFields: [
      {
        fields: [
          { name: 'data[]', type: 'Array', description: 'All travelers on the booking.' },
          { name: 'data[].ticketNumber', type: 'String', description: 'E-ticket number.' },
          { name: 'data[].travelerType', type: 'String', description: '`ADT`, `CHD`, `KID` or `INF`.' },
          { name: 'data[].ssr', type: 'Array', description: 'Baggage, meals and seats for each route.' },
        ],
      },
    ],
    errors: [
      { status: 400, message: 'Booking cannot be ticketed. Booking status {status}', meaning: 'Only `ON_HOLD` bookings can be ticketed.' },
      { status: 400, message: 'Price Changed!', meaning: 'Call [Reprice](/booking/reprice), confirm the new total, then issue again.' },
      { status: 400, message: 'Insufficient cash balance to issue ticket', meaning: 'Top up your balance, or pay from credit.' },
      { status: 400, message: 'Credit usage is not permitted for your account. Please contact support to enable credit access.', meaning: 'Use `cash`, or ask support to enable credit.' },
      { status: 400, message: 'Ticket issue is already in progress for this booking. Please wait and refresh.', meaning: 'Do not retry. Poll Get Booking instead.' },
      bookingNotFound,
      { status: 422, message: '"card" is not a valid choice.', meaning: '`pay_from` must be `cash` or `credit`.', fields: { pay_from: ['"card" is not a valid choice.'] } },
    ],
    rateLimit: '10 requests per minute',
  },

  void: {
    id: 'void',
    title: 'Void Ticket API',
    overview: [
      'Void issued tickets. Voiding is only possible while the airline still allows it; after that, use [Refund Ticket](/ticketing/refund).',
      'Set `confirm` to `false` to see the charge first.',
    ],
    notes: [
      { kind: 'warning', title: '`confirm` defaults to `true`', text: 'If you leave `confirm` out, the void is submitted immediately.' },
    ],
    pathParams: [bookingIdParam],
    body: [
      passengersField('void'),
      { name: 'confirm', type: 'Boolean', required: 'No', description: '`false` returns the service charge only. `true` (default) submits the void.' },
      { name: 'remarks', type: 'String', required: 'No', description: 'Free-text note.' },
    ],
    responseFields: [{ fields: requestFields }],
    variants: [
      {
        title: 'Check the Charge First',
        text: 'Send `confirm: false` to get the service charge without voiding anything.',
        request: { passengers: ['MR JOHN DOE'], confirm: false },
        response: envelope('Void charge retrieved successfully.', { totalServiceCharge: 500, currency: 'BDT' }),
      },
    ],
    errors: [
      { status: 400, message: 'Booking cannot be voided. Booking status {status}', meaning: 'Only `TICKETED` bookings can be voided.' },
      { status: 400, message: 'This booking cannot be voided.', meaning: 'The ticket is no longer eligible. Request a refund instead.' },
      { status: 400, message: 'Kindly void all issued tickets.', meaning: 'This airline does not allow a partial void. Leave `passengers` out.' },
      passengerNotFound,
      bookingNotFound,
      { status: 422, message: 'This list may not be empty.', meaning: '`passengers` is an empty list. Name at least one passenger, or leave it out.', fields: { passengers: ['This list may not be empty.'] } },
    ],
    rateLimit: '20 requests per minute, shared by all booking operations',
  },

  refund: {
    id: 'ticket-refund',
    title: 'Refund Ticket API',
    overview: [
      'Request a refund for issued tickets, for the whole booking or for selected passengers.',
      'Set `confirm` to `false` to get a quote first, then send the same request with `confirm: true`.',
    ],
    notes: [
      { kind: 'warning', title: '`confirm` defaults to `true`', text: 'If you leave `confirm` out, the refund is submitted immediately.' },
    ],
    pathParams: [bookingIdParam],
    body: [
      passengersField('refund'),
      { name: 'confirm', type: 'Boolean', required: 'No', description: '`false` returns a quote only. `true` (default) submits the refund.' },
      { name: 'remarks', type: 'String', required: 'No', description: 'Free-text note.' },
    ],
    responseFields: [
      { title: 'With confirm: true', fields: requestFields },
      {
        title: 'With confirm: false',
        fields: [
          { name: 'quotes[].name', type: 'String', description: 'Passenger name.' },
          { name: 'quotes[].ticketNumber', type: 'String', description: 'Ticket to be refunded.' },
          { name: 'quotes[].ticketPrice', type: 'Number', description: 'Price paid for the ticket.' },
          { name: 'quotes[].refundFee', type: 'Number', description: 'Fee deducted from the refund.' },
          { name: 'quotes[].refundAmount', type: 'Number', description: 'Amount you will receive.' },
          { name: 'quotes[].currency', type: 'String', description: 'Currency of the amounts.' },
        ],
      },
    ],
    variants: [
      {
        title: 'Get a Quote First',
        text: 'Send `confirm: false` to see the fee and refund amount without submitting anything.',
        request: { passengers: ['MR JOHN DOE'], confirm: false },
        response: envelope('Refund quote generated successfully.', {
          quotes: [
            { name: 'MR JOHN DOE', ticketNumber: '9990000000001', ticketPrice: 41610, refundFee: 5000, refundAmount: 36610, currency: 'BDT' },
          ],
        }),
      },
    ],
    errors: [
      { status: 400, message: 'Booking cannot be refunded. Booking status {status}', meaning: 'Only `TICKETED` bookings can be refunded.' },
      { status: 400, message: 'This booking cannot be refund.', meaning: 'The ticket is not eligible for an online refund. Contact support.' },
      { status: 400, message: 'Kindly refund all issued tickets.', meaning: 'This airline does not allow a partial refund. Leave `passengers` out.' },
      passengerNotFound,
      bookingNotFound,
      { status: 422, message: 'This list may not be empty.', meaning: '`passengers` is an empty list. Name at least one passenger, or leave it out.', fields: { passengers: ['This list may not be empty.'] } },
    ],
    rateLimit: '20 requests per minute, shared by all booking operations',
  },
}
