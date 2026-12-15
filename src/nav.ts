export interface NavItem {
  title: string
  path: string
  /** Key in `endpoints`, for pages that document an endpoint. */
  endpoint?: string
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

export const nav: NavGroup[] = [
  {
    title: 'Get Started',
    items: [
      { title: 'Introduction', path: '/get-started/introduction' },
      { title: 'Authentication', path: '/get-started/authentication', endpoint: 'auth' },
      { title: 'Booking Flow', path: '/get-started/booking-flow' },
    ],
  },
  {
    title: 'Flight APIs',
    items: [
      { title: 'Flight Search', path: '/flight/search', endpoint: 'search' },
      { title: 'Flight Price', path: '/flight/price', endpoint: 'price' },
    ],
  },
  {
    title: 'Booking APIs',
    items: [
      { title: 'Create Booking', path: '/booking/create', endpoint: 'book' },
      { title: 'Get Booking', path: '/booking/get', endpoint: 'getBooking' },
      { title: 'Reprice', path: '/booking/reprice', endpoint: 'reprice' },
      { title: 'Cancel Booking', path: '/booking/cancel', endpoint: 'cancel' },
      { title: 'PNR Split', path: '/booking/pnr-split', endpoint: 'split' },
    ],
  },
  {
    title: 'Ticketing APIs',
    items: [
      { title: 'Issue Ticket', path: '/ticketing/issue', endpoint: 'issue' },
      { title: 'Void Ticket', path: '/ticketing/void', endpoint: 'void' },
      { title: 'Refund Ticket', path: '/ticketing/refund', endpoint: 'refund' },
    ],
  },
  {
    title: 'Reference',
    items: [
      { title: 'Error Handling', path: '/reference/errors' },
      { title: 'Codes & Statuses', path: '/reference/codes' },
    ],
  },
]

export const pages = nav.flatMap((group) => group.items.map((item) => ({ ...item, group: group.title })))
