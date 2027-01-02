// Content for the AI automation page. It comes from the hotel, restaurant and business development
// product pages; screens are the real software with sample data. Images live in public/ai.

export const NAV = [
  { href: '/', label: 'Graphic design' },
  { href: '/reels', label: 'Reels' },
  { href: '/social-media', label: 'Social media' },
  { href: '/website-development', label: 'Website' },
  { href: '/branding', label: 'Branding' },
  { href: '/meta-ads', label: 'Meta ads' },
  { href: '/google-ads', label: 'Google ads' },
  { href: '/personal-branding', label: 'Personal brand' },
];
export const TEL = 'tel:+917389315616';
export const WHATSAPP = 'https://wa.me/917389315616';
export const FORM = 'https://obsidiansix.com/contactus/';

export const img = (name: string) => `/ai/${name}.webp`;

// ---------- The night city: stops in the order the camera visits them ----------
export const STOPS = [
  {
    id: 'business', name: 'Business development', line: 'No enquiry is forgotten between the first call and the payment.',
    facts: ['New enquiries are timed for a call in 15 minutes', 'A missed call alerts the backup and the founder'],
    board: 'business/pipeline', phone: 'business/phone', accent: '#FFDD57',
  },
  {
    id: 'restaurant', name: 'Restaurant', line: 'Every outlet’s sales, bills and cash, checked each night.',
    facts: ['Repeated supplier bills are stopped', 'Cash is counted before the expected figure is shown'],
    board: 'restaurant/manager-today', phone: 'restaurant/owner-home', accent: '#FFC9A8',
  },
  {
    id: 'hotel', name: 'Hotel', line: 'The front desk, the owner and every shift work from the same record.',
    facts: ['Bookings from travel sites are listed by themselves', 'Payments received are compared with what staff recorded'],
    board: 'hotel/frontdesk', phone: 'hotel/rooms', accent: '#F0DCB4',
  },
] as const;

// ---------- Hotel ----------
export const DAY = [
  { time: '8 am', title: 'Housekeeping starts the floor', body: 'Staff tap each room on their own phone: clean, occupied, dirty or under repair. If a shift report does not arrive, the owner gets an alert.', photo: 'hotel/corridor', screen: 'hotel/rooms', phone: true, bg: '#FCEBE0', dark: false },
  { time: '11 am', title: 'Bookings come in on their own', body: 'New bookings from MakeMyTrip, Goibibo, Agoda and Airbnb are read from your booking email and placed in one list. Direct bookings from your website land there too.', photo: 'hotel/lobby', screen: 'hotel/upcoming', bg: '#F3DDD3', dark: false },
  { time: '2 pm', title: 'Check-in without the register', body: 'Reception sees which rooms are ready, checks the guest in and takes the payment on the same screen. Staff can correct an entry for two days, and every change is logged.', photo: 'hotel/reception', screen: 'hotel/frontdesk', bg: '#E6BFB6', dark: false },
  { time: '8 pm', title: 'Dinner goes straight to the bill', body: 'The guest scans the code in the room and orders. Reception accepts, the kitchen ticket prints, and the amount is added to the room bill.', photo: 'hotel/night', screen: 'hotel/food', bg: '#5D1A33', dark: true },
  { time: '11 pm', title: 'The cash is counted, and it matches', body: 'Income, expenses, cash and pending dues close on one page. The owner can read it from home.', photo: 'hotel/green', screen: 'hotel/finance', bg: '#27091A', dark: true },
];

export const ROOM_STATE = {
  o: { name: 'Occupied', color: '#A23A5A' },
  c: { name: 'Clean and ready', color: '#4D7154' },
  d: { name: 'Needs cleaning', color: '#94691F' },
} as const;
export type Room = { n: number; s: keyof typeof ROOM_STATE; note: string };
export const FLOORS: { name: string; type: string; photo: string; rooms: Room[] }[] = [
  { name: 'Third floor', type: 'Super Deluxe', photo: 'hotel/king', rooms: [
    { n: 301, s: 'c', note: 'Free tonight' }, { n: 302, s: 'o', note: 'Checks out tomorrow' }, { n: 303, s: 'c', note: 'Free tonight' }, { n: 304, s: 'o', note: 'Balance due ₹1,680' }] },
  { name: 'Second floor', type: 'Balcony Deluxe', photo: 'hotel/wood', rooms: [
    { n: 201, s: 'd', note: 'Next guest arrives at 2 pm' }, { n: 202, s: 'o', note: 'Booked on MakeMyTrip' }, { n: 203, s: 'o', note: '2 nights, fully paid' }, { n: 204, s: 'c', note: 'Arriving today' }, { n: 205, s: 'o', note: 'Food order added to the bill' }] },
  { name: 'First floor', type: 'Deluxe', photo: 'hotel/grey', rooms: [
    { n: 101, s: 'o', note: 'Booked on the hotel website' }, { n: 102, s: 'o', note: 'Checks out today' }, { n: 103, s: 'c', note: 'Free tonight' }, { n: 104, s: 'd', note: 'Cleaning started' }, { n: 105, s: 'o', note: 'Booked on Agoda' }, { n: 106, s: 'd', note: 'Guest left at 10:40 am' }] },
];

export const OWNER = [
  { src: 'hotel/paytm', title: 'Money that does not match', body: 'Paytm receipts are compared with what staff recorded. Missing payments and wrong amounts stay flagged until someone writes what they found.' },
  { src: 'hotel/reviews', title: 'A guest who left unhappy', body: 'Bad reviews move to the top of the screen, with the staff who were on duty. Call the guest, fix the problem, then reply.' },
];

// ---------- Restaurant ----------
export const CHECKS = [
  { title: 'The owner’s phone', body: 'Both restaurants on one screen, with the few things that need a decision.', list: ['Yesterday’s profit, food cost and bar cost', 'Orders, bills and advances to approve', 'Who to pay, how much and how late', 'Profit and loss per outlet, by day or month', 'A question box that answers from the books'], phones: ['restaurant/owner-home', 'restaurant/owner-review', 'restaurant/owner-ask'], stamp: 'Ready each morning' },
  { title: 'Bills that check themselves', body: 'Every supplier bill is compared with the order and with earlier bills before it is booked.', list: ['A repeated invoice number is stopped', 'A bill above the order goes to the owner', 'Price rises are pointed out, item by item', 'AI can read the photo of the bill and fill in the lines'], src: 'restaurant/manager-duplicate', stamp: 'Repeat stopped' },
  { title: 'A night close that is honest', body: 'The manager counts notes and coins first. Only then does the system show what should be there.', list: ['Cash, card, transfer and delivery app totals compared', 'Every difference needs a reason', 'Larger differences wait for the owner', 'A day nobody closed is locked and flagged'], src: 'restaurant/office-closes', stamp: 'Counted first' },
  { title: 'Suppliers and payments', body: 'One running account for each supplier and each outlet.', list: ['Balance, due date and days late', 'Overpayments caught and carried forward', 'Statement text ready to send on WhatsApp'], src: 'restaurant/manager-suppliers', stamp: 'Late days shown' },
  { title: 'Staff, advances and salaries', body: 'Attendance marked daily feeds the salary run.', list: ['Present, absent, half day, leave or off', 'Advances approved by the owner and recovered from salary', 'Repeated absence flagged before payday'], src: 'restaurant/manager-staff', stamp: 'Feeds payroll' },
  { title: 'Books that always balance', body: 'Behind the simple screens is full double-entry accounting.', list: ['Trial balance, ledgers and journal per outlet', 'Nothing is edited or deleted. A correction is a reversal plus a new entry', 'Who did what, when, and on which device'], src: 'restaurant/office-ledgers', stamp: 'Debits = credits' },
];

// ---------- Business development ----------
export const LEAD = [
  { stage: 'Enquiry arrives', title: 'It lands in one place', body: 'From an ad sheet, the website form or a quick add on the phone. Repeat enquiries join the old lead.', src: 'business/phone', phone: true },
  { stage: '15 minute clock', title: 'The clock starts', body: 'The right person is alerted at once. If nobody calls in time, the backup and the founder are told.', src: 'business/today' },
  { stage: 'Call and qualify', title: 'Logged in seconds', body: 'Choose what happened, write one line and set the next step. Need, budget, decision maker and timing are confirmed before a proposal.', src: 'business/log-call' },
  { stage: 'Proposal', title: 'Follow-ups set themselves', body: 'Day 3 and day 7 are added for you. On day 8 it asks for a decision.', src: 'business/lead' },
  { stage: 'Invoice and payment', title: 'Open until the money is in', body: 'The reminder stays until the payment is marked as received. The founder sees every stage on one dashboard.', src: 'business/dashboard' },
];

// ---------- Demos ----------
export type DemoTab = { label: string; src: string; phone?: boolean; outside?: boolean };
export const DEMOS: Record<'hotel' | 'restaurant' | 'business', { title: string; lead: string; poster: string; tabs: DemoTab[]; tries: [string, string][]; note: string }> = {
  hotel: {
    title: 'Hotel software, live', lead: 'The front desk and the staff app, running on a demo hotel.', poster: 'hotel/frontdesk',
    tabs: [
      { label: 'Front desk', src: 'https://hoteldemo.46.28.44.192.sslip.io/', outside: true },
      { label: 'Staff app', src: 'https://opsdemo.46.28.44.192.sslip.io/', outside: true, phone: true },
    ],
    tries: [['As reception', 'Open the front desk and tap a room to change its status.'], ['As the owner', 'Open Finance audit and read one day of income, cash and dues.'], ['As housekeeping', 'Switch to the staff app and mark the rooms at the end of a shift.']],
    note: 'Logins are shown on each demo page. Sample hotel with sample data.',
  },
  restaurant: {
    title: 'Be the owner, the manager or head office', lead: 'The working software with two sample restaurants in it. Press anything.', poster: 'restaurant/manager-today',
    tabs: [
      { label: 'Owner', src: '/ai/demo/restaurant.html#owner', phone: true },
      { label: 'Manager', src: '/ai/demo/restaurant.html#gm' },
      { label: 'Head office', src: '/ai/demo/restaurant.html#admin' },
    ],
    tries: [['As the owner', 'Open Review and approve tomorrow’s orders. Then open Ask and pick a question.'], ['As the manager', 'Choose Willow Cafe and press Fix on the bill that was entered twice.'], ['As head office', 'Open Day closes to see who closed each night and any cash difference.']],
    note: 'Restaurants, people, suppliers and figures are made up. It starts fresh when you reload.',
  },
  business: {
    title: 'Send an enquiry and watch what happens', lead: 'The working app with sample leads.', poster: 'business/pipeline',
    tabs: [{ label: 'Lead desk', src: '/ai/demo/business.html' }],
    tries: [['Send a new enquiry', 'Press the blue button at the top. It is assigned, timed and added to the call list.'], ['Log a call', 'Open the lead and press Log contact. It will not save without a next step.'], ['Switch person', 'Use “View as” to see the same leads as the person who has to call.']],
    note: 'Companies, people and amounts are made up. It starts fresh when you reload.',
  },
};

// ---------- How it works ----------
export const LANES = [
  { id: 'hotel', name: 'Hotel', color: '#8A2A44', steps: ['A booking email arrives from a travel site', 'It is read and listed by itself', 'The front desk sees the guest and the room'] },
  { id: 'restaurant', name: 'Restaurant', color: '#A3201F', steps: ['A supplier bill is photographed', 'It is compared with the order and older bills', 'A repeat is stopped before it is booked'] },
  { id: 'business', name: 'Sales', color: '#1F49E0', steps: ['An enquiry lands from an ad', 'It is assigned and a 15 minute clock starts', 'A missed call alerts the backup and founder'] },
];
export const STEPS = [
  { title: 'Follow one real day', body: 'We sit with your team and write down each step, paper and phone call.' },
  { title: 'Choose what should run by itself', body: 'Start with the step that loses the most money or time.' },
  { title: 'Build it with your rules', body: 'Limits, approvals and alerts match how you already decide.' },
  { title: 'Run it beside the old way', body: 'Your team uses both until the numbers agree. Then the old way stops.' },
];

// ---------- Hotel walkthrough: the chapters and narration of the product video, shown on the real screens ----------
// zoom: [x%, y%, scale] the camera settles on
export type Shot = { title: string; src: string; zoom: [number, number, number]; photo?: boolean; phone?: boolean; lines: string[] };
export const TOUR: Shot[] = [
  { title: 'Why change', src: 'hotel/desk', photo: true, zoom: [45, 40, 1.25], lines: ['Running a hotel means rooms, bookings, cash and staff, all moving at once.', 'In many hotels, it still runs on paper registers and phone calls.'] },
  { title: 'What it is', src: 'hotel/frontdesk', zoom: [50, 30, 1.12], lines: ['The main software is for your front desk and the owner.', 'A daily ops app is for your staff.'] },
  { title: 'Front desk', src: 'hotel/frontdesk', zoom: [66, 72, 1.7], lines: ['Every room is here: occupied, clean, or waiting to be cleaned.', 'Check-ins, check-outs and guest bookings sit on the same screen.'] },
  { title: 'Online bookings', src: 'hotel/upcoming', zoom: [40, 50, 1.5], lines: ['MakeMyTrip, Goibibo, Booking.com, Agoda and Airbnb all land in one list.', 'Nobody has to type them in by hand.'] },
  { title: 'Website and pricing', src: 'hotel/king', photo: true, zoom: [60, 50, 1.25], lines: ['Your own website takes direct bookings too.', 'Smart pricing can keep your rate just below the lowest platform price on quiet nights.'] },
  { title: 'QR food orders', src: 'hotel/food', zoom: [50, 70, 1.35], lines: ['Guests scan a QR code to order food.', 'Accept the order, and it goes straight onto the room bill.'] },
  { title: 'Owner view', src: 'hotel/finance', zoom: [62, 28, 1.6], lines: ['Finance audit shows income, expenses, cash and pending dues, for every single day.', 'Anything past two days needs the owner’s approval.'] },
  { title: 'Bad reviews', src: 'hotel/reviews', zoom: [60, 30, 1.5], lines: ['Bad reviews come straight to the top.', 'Call the guest, fix the problem, and see which staff were on duty.'] },
  { title: 'Staff app', src: 'hotel/rooms', phone: true, zoom: [50, 30, 1.15], lines: ['Shift reports, room cleaning, kitchen stock and cash handover, sent in from the floor.', 'If someone does not send their report, the owner sees an alert.'] },
  { title: '30-room hotel', src: 'hotel/night', photo: true, zoom: [50, 60, 1.25], lines: ['Now imagine a hotel with thirty rooms.', 'Every room, every booking, every rupee and every shift, visible from wherever you are.'] },
];

// ===== Edit hotel prices here =====
export const PLANS = [
  { name: 'Web Software', month: 6000, year: 60000, body: 'For the front desk and the owner.', list: ['Bookings and guest journey', 'OTA booking auto sync: MakeMyTrip, Goibibo, Agoda, Airbnb', 'Auto checkout with payment control', 'Food billing and KOT', 'Staff 2-day edit, with logs', 'Daily finance audit and cash matching', 'Inventory and utilities tracking', 'Bad review alert and resolution'] },
  { name: 'Web + Mobile App', month: 9000, year: 75000, body: 'For the front desk, the owner and every shift.', list: ['Everything in Web Software', 'Owner’s Daily Ops app', 'Staff and housekeeping operations', 'Shift reports and cash handover', 'Kitchen stock count', 'Complaints and staff fines', 'Alert when a report is missing'] },
];

// ---------- Restaurant: one day, and what makes it different ----------
export const RDAY = [
  { time: 'Morning', body: 'Deliveries are received against the order. The bill and the goods are photographed.', src: 'restaurant/manager-today' },
  { time: 'Midday', body: 'Card payouts and cash banked are matched to the day they came from.', src: 'restaurant/office-overview' },
  { time: 'Evening', body: 'The chef sends tomorrow’s orders. Large ones wait for the owner’s OK.', src: 'restaurant/owner-review', phone: true },
  { time: 'After closing', body: 'Sales arrive from the billing system’s day-end email. The manager counts cash before seeing the expected figure.', src: 'restaurant/manager-close' },
  { time: 'That night', body: 'The owner sees profit for the day and anything that does not match.', src: 'restaurant/owner-profit', phone: true },
];
export const TRUTHS = [
  { title: 'It looks for trouble by itself', body: 'Card money that never reached the bank, generator diesel rising while hours stay the same, one waiter with too many voids. These show up as alerts.', src: 'restaurant/office-overview' },
  { title: 'AI reads, the system calculates', body: 'AI can read a bill or answer a question. It never changes the books and never does the maths.', src: 'restaurant/owner-ask', phone: true },
  { title: 'Each person sees their own part', body: 'The manager never sees the bank balance or salaries. The owner sees everything.', src: 'restaurant/office-audit' },
  { title: 'It works on a weak network', body: 'Entries wait on the phone and send when the network returns.', src: 'restaurant/owner-money', phone: true },
];

// ---------- Business development: features and rules ----------
export const SLATS = [
  { title: 'A daily list for each person', body: 'Nobody has to remember who to call.', src: 'business/today', list: ['New leads first, then overdue, then today', 'Last conversation shown beside each task', 'Call or open WhatsApp from the same row', 'Leads with no contact for 7 days are brought back'] },
  { title: 'One page for each lead', body: 'Anyone can pick up the conversation where it stopped.', src: 'business/lead', list: ['Every call, message and meeting in order', 'What happens next, and who does it', 'Proposals and invoices with their dates'] },
  { title: 'Calls logged in seconds', body: 'Choose what happened, write one line and set the next step.', src: 'business/log-call', list: ['The next step and date are suggested', 'A lead cannot be left without a next step', 'The stage moves by itself after a call or meeting'] },
  { title: 'A dashboard for the founder', body: 'See where deals are stuck without asking the team.', src: 'business/dashboard', list: ['Open deals, hot leads and unpaid invoices', 'Who is handling what, and who is behind', 'Which campaign brings real business', 'How fast new leads are called'] },
  { title: 'Reasons for every delay', body: 'When a task is pushed back, the app asks why.', src: 'business/issues', list: ['Repeated reasons rise to the top', 'Each one can be marked solved', 'Fix the cause, not one lead at a time'] },
];
export const RULES = [
  { title: 'The rule is built in', body: 'Every open lead has an owner, a next step and a date. The app refuses to save anything less.', bg: '#FFDD57', ink: '#12141D' },
  { title: 'Silence is noticed', body: 'A missed first call, a quiet lead or a late payment raises its own alert.', bg: '#C8102E', ink: '#FFFFFF' },
  { title: 'It knows working hours', body: 'A lead that arrives at night is timed from the next working morning.', bg: '#1F49E0', ink: '#FFFFFF' },
  { title: 'No duplicate leads', body: 'Phone, email, website and company name are checked before a new lead is made.', bg: '#E7F5FD', ink: '#12141D' },
];

// ---------- Questions ----------
export const FAQ: { name: string; list: [string, string][] }[] = [
  { name: 'Hotel', list: [
    ['Does it close my rooms on MakeMyTrip or Booking.com?', 'No. It reads bookings and cancellations from those platforms’ emails into your front desk. You still update rooms and rates on each platform in its own extranet, or with a channel manager.'],
    ['What if a booking email has missing details?', 'Some Booking.com emails leave out the guest’s name or room. The booking still appears, with a note telling staff to check the extranet.'],
    ['Do I need new computers?', 'No. It runs in a web browser. Reception can use an ordinary computer, and staff use their own phones. You do need an internet connection.'],
    ['Can staff change old entries?', 'Staff can correct the last two days. Anything older goes to the owner as a request, with the reason written on it.'],
    ['Do I need a Paytm gateway account for the cross-check?', 'No. You can upload the payments report from your Paytm business account. A gateway account lets it sync without the upload.'],
  ] },
  { name: 'Restaurant', list: [
    ['Do we have to change our billing system?', 'No. The system works from the day-end sales summary your billing system emails. If it does not send one, the manager can type the figures from the day-end report.'],
    ['Can it run more than one restaurant?', 'Yes. Each outlet has its own books, manager and suppliers, and the owner sees them separately or together.'],
    ['What do staff need?', 'A web browser. Managers usually work on a laptop and owners on a phone.'],
    ['Can a manager change an old entry?', 'No. Once a day is locked, only the owner or head office can reopen it, with a written reason.'],
    ['Is AI needed for it to work?', 'No. All checks and totals run without AI. Reading bills from photos and the open question box are added when you want them. They are switched off in this demo.'],
  ] },
  { name: 'Business development', list: [
    ['Where can enquiries come from?', 'Ad campaign sheets, a website form, referrals, research lists, or a quick add by the founder.'],
    ['Can we change the stages and times?', 'Yes. The minutes to first call, working hours, follow-up days and who gets new leads can be changed to suit your team.'],
    ['Does it work on a phone?', 'Yes. It opens in the browser, can be added to the home screen, and can send alerts to the phone.'],
    ['Does it send messages to leads by itself?', 'No. It opens the call or WhatsApp chat for your team and keeps the record. A person always speaks to the lead.'],
  ] },
];
