// Sample data for the demo. Dates are relative to the day the data is first generated.
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const day = (offset = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); return iso(d) }

export const STAFF = [
  { id: 'S1', name: 'Imran Khan', role: 'Store Manager', target: 450000 },
  { id: 'S2', name: 'Karthik Raja', role: 'Senior Stylist', target: 350000 },
  { id: 'S3', name: 'Faizal Ahmed', role: 'Sales Executive', target: 250000 },
  { id: 'S4', name: 'Vignesh Kumar', role: 'Sales Executive', target: 250000 },
]
export const CATEGORIES = ['Shirts', 'Trousers', 'Jeans', 'Suits & Blazers', 'Ethnic Wear', 'T-Shirts', 'Accessories']
export const SOURCES = ['Walk-in', 'Instagram', 'WhatsApp', 'Referral', 'Google', 'Wedding Expo']
export const STAGES = ['New', 'Contacted', 'Trial Visit', 'Negotiation', 'Won']
export const ALT_STAGES = ['Received', 'In Stitching', 'Ready', 'Delivered']
export const MEASURES = ['Neck', 'Chest', 'Waist', 'Hip', 'Shoulder', 'Sleeve', 'Shirt Length', 'Inseam']

const P = (id, name, category, brand, price, cost, sizes) => ({ id, sku: `BM-${id}`, name, category, brand, price, cost, sizes })
const S = (a, b, c, d, e) => ({ S: a, M: b, L: c, XL: d, XXL: e })
const W = (a, b, c, d, e) => ({ 30: a, 32: b, 34: c, 36: d, 38: e })
const PRODUCTS = [
  P('1001', 'Oxford Formal Shirt – White', 'Shirts', 'Bawa Signature', 1499, 820, S(8, 14, 16, 9, 4)),
  P('1002', 'Linen Casual Shirt – Sage', 'Shirts', 'Bawa Linen', 1899, 1050, S(5, 9, 11, 6, 2)),
  P('1003', 'Checked Flannel Shirt', 'Shirts', 'Bawa Casual', 1299, 700, S(1, 2, 1, 0, 0)),
  P('2001', 'Slim Fit Trouser – Charcoal', 'Trousers', 'Bawa Signature', 1799, 960, W(6, 12, 10, 7, 3)),
  P('2002', 'Stretch Chino – Khaki', 'Trousers', 'Bawa Casual', 1599, 840, W(7, 10, 9, 5, 2)),
  P('3001', 'Indigo Tapered Jeans', 'Jeans', 'Bawa Denim', 2199, 1180, W(9, 15, 12, 6, 3)),
  P('3002', 'Black Slim Jeans', 'Jeans', 'Bawa Denim', 1999, 1090, W(0, 2, 2, 1, 0)),
  P('4001', 'Two-Piece Suit – Navy', 'Suits & Blazers', 'Bawa Atelier', 8999, 5200, S(1, 3, 4, 2, 1)),
  P('4002', 'Linen Blazer – Beige', 'Suits & Blazers', 'Bawa Atelier', 4499, 2500, S(2, 4, 3, 2, 0)),
  P('5001', 'Silk Kurta Set – Ivory', 'Ethnic Wear', 'Bawa Heritage', 3299, 1750, S(4, 7, 8, 5, 2)),
  P('5002', 'Sherwani – Maroon Zari', 'Ethnic Wear', 'Bawa Heritage', 12999, 7600, S(0, 1, 2, 1, 0)),
  P('5003', 'Premium Cotton Dhoti', 'Ethnic Wear', 'Bawa Heritage', 899, 470, { Free: 42 }),
  P('6001', 'Pima Cotton Polo', 'T-Shirts', 'Bawa Casual', 999, 480, S(10, 18, 17, 8, 5)),
  P('6002', 'Crew Neck Tee – Black', 'T-Shirts', 'Bawa Casual', 599, 260, S(12, 20, 19, 11, 6)),
  P('7001', 'Leather Belt – Tan', 'Accessories', 'Bawa Leather', 799, 360, { Free: 35 }),
  P('7002', 'Silk Tie & Pocket Square', 'Accessories', 'Bawa Atelier', 1199, 540, { Free: 4 }),
]

const NAMES = [
  ['Mohammed Rafi', 'Anna Nagar'], ['Arun Prakash', 'KK Nagar'], ['Syed Ibrahim', 'Thillai Nagar'], ['Praveen Kumar', 'Cantonment'],
  ['Abdul Kader', 'Palakkarai'], ['Suresh Babu', 'Srirangam'], ['Naveen Raj', 'Woraiyur'], ['Riyaz Basha', 'Anna Nagar'],
  ['Dinesh Karthik', 'Crawford'], ['Sameer Ali', 'KK Nagar'], ['Hari Haran', 'Tennur'], ['Yusuf Sheriff', 'Beema Nagar'],
]

export function seed() {
  let r = 7
  const rnd = (n) => { r = (r * 16807) % 2147483647; return r % n }
  const customers = NAMES.map(([name, area], i) => ({
    id: `C${101 + i}`, name, area, phone: `90000 ${10001 + i * 137}`,
    since: day(-400 + i * 25), birthday: day(i * 3 - 2), points: 120 + rnd(900), due: 0,
    fit: ['Slim', 'Regular', 'Tailored'][i % 3], size: ['M', 'L', 'XL', 'L'][i % 4],
    measures: i % 3 === 2 ? {} : { Neck: 15 + (i % 3) * 0.5, Chest: 38 + (i % 4) * 2, Waist: 32 + (i % 4) * 2, Hip: 38 + (i % 4) * 2, Shoulder: 17 + (i % 3) * 0.5, Sleeve: 24 + (i % 3) * 0.5, 'Shirt Length': 29 + (i % 3), Inseam: 30 + (i % 3) },
    notes: i % 5 === 0 ? 'Prefers pastel shades. Call before new linen arrivals.' : '',
  }))
  const invoices = []
  let no = 1000
  const popular = [0, 1, 3, 4, 5, 8, 9, 11, 12, 13, 14]
  for (let off = -59; off <= 0; off++) {
    const count = 2 + rnd(4)
    for (let k = 0; k < count; k++) {
      const items = Array.from({ length: 1 + rnd(3) }, () => {
        const p = PRODUCTS[rnd(10) < 1 ? rnd(PRODUCTS.length) : popular[rnd(popular.length)]]
        const sizes = Object.keys(p.sizes)
        return { productId: p.id, name: p.name, category: p.category, size: sizes[rnd(sizes.length)], qty: 1 + (rnd(5) === 0 ? 1 : 0), price: p.price }
      })
      const total = items.reduce((a, x) => a + x.price * x.qty, 0)
      invoices.push({ id: `BM-${++no}`, date: day(off), customerId: customers[rnd(customers.length)].id, staffId: STAFF[rnd(4)].id, items, discount: 0, total, mode: ['UPI', 'Cash', 'Card'][rnd(3)], status: 'Paid' })
    }
  }
  invoices.reverse()
  // A few credit bills, so each customer's due equals their unpaid invoices.
  for (const i of [3, 11, 24]) {
    const inv = invoices[i]
    inv.mode = 'Credit'
    inv.status = 'Unpaid'
    customers.find((c) => c.id === inv.customerId).due += inv.total
  }
  const leads = [
    ['Aslam – Wedding Package', '90000 20001', 'Wedding Expo', 'New', 45000, 1, 'S2'],
    ['TechNova – Staff Uniforms', '90000 20002', 'Google', 'New', 120000, 2, 'S1'],
    ['Gokul – Reception Suit', '90000 20003', 'Instagram', 'Contacted', 18000, 0, 'S2'],
    ['Nazeer – Family Eid Shopping', '90000 20004', 'Referral', 'Contacted', 26000, 3, 'S3'],
    ['Vimal – Sherwani Trial', '90000 20005', 'Walk-in', 'Trial Visit', 32000, 1, 'S2'],
    ['St. Joseph Alumni Blazers', '90000 20006', 'Referral', 'Negotiation', 175000, -1, 'S1'],
    ['Farook – Groom Collection', '90000 20007', 'WhatsApp', 'Negotiation', 58000, 4, 'S4'],
    ['Ramesh – Corporate Gifting', '90000 20008', 'Google', 'Won', 64000, -5, 'S1'],
  ].map(([title, phone, source, stage, value, d, staffId], i) => ({ id: `L${i + 1}`, title, phone, source, stage, value, next: day(d), staffId }))
  const followups = [
    ['Mohammed Rafi', 'Call', 'New linen collection preview', 0], ['Arun Prakash', 'WhatsApp', 'Share new arrival catalogue', -1],
    ['Gokul', 'Visit', 'Reception suit fabric selection', 0], ['Syed Ibrahim', 'Call', 'Feedback on tailored trousers', 1],
    ['Praveen Kumar', 'WhatsApp', 'Birthday offer', 2], ['St. Joseph Alumni', 'Visit', 'Share blazer quotation', -1], ['Vimal', 'Call', 'Confirm sherwani trial slot', 3],
  ].map(([who, type, note, d], i) => ({ id: `F${i + 1}`, who, type, note, date: day(d), done: false }))
  const alterations = [
    ['C101', 'Two-Piece Suit – sleeve shortening', 'In Stitching', 1, 450], ['C103', 'Trouser length & waist', 'Ready', 0, 200],
    ['C105', 'Sherwani chest fitting', 'Received', 3, 900], ['C108', 'Shirt slim fitting (3 pcs)', 'In Stitching', -1, 360],
    ['C102', 'Jeans hemming', 'Received', 1, 120], ['C110', 'Blazer button change', 'Delivered', -3, 150],
  ].map(([customerId, work, stage, d, charge], i) => ({ id: `A${201 + i}`, customerId, work, stage, due: day(d), charge }))
  const campaigns = [
    { id: 'M1', name: 'Festive Linen Preview', audience: 'VIP', channel: 'WhatsApp', date: day(-12), reach: 4, status: 'Sent', message: 'Our new linen range has arrived. Visit this week for early access.' },
    { id: 'M2', name: 'We Miss You – 10% Off', audience: 'Inactive', channel: 'SMS', date: day(5), reach: 2, status: 'Scheduled', message: 'It has been a while! Enjoy 10% off on your next visit.' },
  ]
  const suppliers = [
    { id: 'V1', name: 'Erode Cotton Mills', category: 'Shirts', phone: '90000 30001', payable: 84500, due: day(4) },
    { id: 'V2', name: 'Tirupur Knit Works', category: 'T-Shirts', phone: '90000 30002', payable: 32200, due: day(11) },
    { id: 'V3', name: 'Surat Heritage Fabrics', category: 'Ethnic Wear', phone: '90000 30003', payable: 126000, due: day(-2) },
    { id: 'V4', name: 'Bengaluru Denim House', category: 'Jeans', phone: '90000 30004', payable: 0, due: day(20) },
  ]
  return { products: PRODUCTS, customers, invoices, leads, followups, alterations, campaigns, suppliers, nextNo: no + 1 }
}
