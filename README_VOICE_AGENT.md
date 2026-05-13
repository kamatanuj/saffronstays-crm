# 🎤 SaffronStays Voice Agent Booking System

## Overview
This is a mock booking database and voice agent integration for SaffronStays luxury villa rentals.

## 📁 Files Added

| File | Purpose |
|------|---------|
| `mock-booking-database.js` | Villa availability, booking, pricing engine |
| `voice-agent-handler.js` | API handler for ElevenLabs voice agent |
| `voice-agent-config.json` | ElevenLabs voice agent configuration |

## 🏡 Villa Database

**15 Villas** across 7 locations:
- **Goa**: 6 villas (Beachfront, Heritage, Party, Cliff)
- **Alibaug**: 2 villas (Coastal, Luxury Estate)
- **Lonavala**: 3 villas (Hill, Modern, Valley)
- **Karjat**: 2 villas (Valley, Farm)
- **Kamshet**: 1 villa (Adventure)
- **Pawna**: 1 villa (Lakefront)
- **Nashik**: 1 villa (Vineyard)

## 🎤 Voice Agent Features

### 1. Search Villas
- By location, guests, budget, amenities
- Filter by type (beachfront, hill, party, etc.)
- Pet-friendly and senior-friendly options

### 2. Check Availability
- Real-time availability for 90 days
- Special offers detection
- Weekend/peak season pricing

### 3. Pricing Calculator
- Dynamic pricing with discounts:
  - Weekend Special: 20% off
  - Extended Stay: 15% off (5+ nights)
  - Early Bird: 10% off (30+ days advance)
- GST calculation (18%)
- Per-person cost breakdown

### 4. Create Booking
- Store guest details
- Generate booking ID
- Mark dates as unavailable
- Calculate total with taxes

### 5. Manage Bookings
- Get booking details
- Cancel with 80% refund
- Track payment status

## 🔌 API Endpoints

### Search Villas
```
GET /api/saffronstays/villas?location=Goa&guests=6&max_budget=40000
```

### Check Availability
```
GET /api/saffronstays/villas/villa_001/availability?check_in=2026-05-20&check_out=2026-05-23
```

### Get Pricing
```
GET /api/saffronstays/villas/villa_001/pricing?check_in=2026-05-20&check_out=2026-05-23&guests=6
```

### Create Booking
```
POST /api/saffronstays/bookings
{
  "villa_id": "villa_001",
  "guest_name": "John Doe",
  "email": "john@example.com",
  "phone": "+91 98765 43210",
  "check_in": "2026-05-20",
  "check_out": "2026-05-23",
  "guests": 6,
  "special_requests": "Birthday celebration setup"
}
```

### Get Booking
```
GET /api/saffronstays/bookings/SAFF1001
```

### Cancel Booking
```
POST /api/saffronstays/bookings/SAFF1001/cancel
```

## 🤖 ElevenLabs Integration

### Voice Agent ID
`agent_6701krd3t2ezeyyr4ezd0ywd1rw3`

### Tools Available
1. **search_villas** - Search by location, guests, budget
2. **check_availability** - Check specific dates
3. **get_pricing** - Calculate total cost
4. **create_booking** - Complete reservation
5. **get_booking** - Check existing booking
6. **cancel_booking** - Cancel reservation

### Sample Conversations

**Customer**: "Find me a villa in Goa for 6 people"
**Agent**: "I found 6 villas in Goa. Here are the top options:
1. Sunset Beach Villa in North Goa - 3 bedrooms, up to 6 guests, ₹35,000 per night
2. The Ocean View Estate in North Goa - 4 bedrooms, up to 8 guests, ₹45,000 per night
..."

**Customer**: "What's the price for 3 nights at Sunset Beach Villa?"
**Agent**: "For 3 nights at Sunset Beach Villa:
Base Price: ₹105,000
Taxes (18% GST): ₹18,900
Total: ₹123,900
Per person: ₹20,650"

**Customer**: "Book it for May 20-23"
**Agent**: "Booking confirmed! Your ID is SAFF1001. Total: ₹123,900. Confirmation email sent."

## 🚀 Deployment

### Cloudflare Workers
The API endpoints are designed to work with Cloudflare Workers for serverless deployment.

### Environment Variables
```env
ELEVENLABS_API_KEY=sk_04df1fa3d2cb829ba814e1cfc4e7fcacfb8cf1cc2d5b7b46
AGENT_ID=agent_6701krd3t2ezeyyr4ezd0ywd1rw3
```

## 📊 Pricing Tiers

| Category | Price Range | Villas |
|----------|-------------|--------|
| Standard | ₹15,000-25,000 | 4 |
| Premium | ₹25,000-45,000 | 5 |
| Luxury | ₹35,000-55,000 | 4 |
| Ultra-Luxury | ₹45,000+ | 2 |

## 📝 Notes

- This is a **mock database** for testing voice agent integration
- Real implementation would connect to actual booking system
- Availability is randomly generated for demo purposes
- Prices are indicative and may vary

---

**Status**: ✅ Ready for ElevenLabs Voice Agent Integration