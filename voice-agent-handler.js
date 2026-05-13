/**
 * SaffronStays Voice Agent API Handler
 * Handles requests from ElevenLabs voice agent
 */

// Import mock database
const mockDB = require('./mock-booking-database');

/**
 * Main handler for voice agent requests
 */
async function handleVoiceAgentRequest(request) {
  const { intent, parameters, conversation_id } = request;
  
  console.log(`🎤 Voice Agent Request [${conversation_id}]:`, intent);
  console.log('Parameters:', parameters);
  
  try {
    // Handle different intents
    switch (intent) {
      case 'search_villas':
        return handleSearchVillas(parameters);
        
      case 'check_availability':
        return handleCheckAvailability(parameters);
        
      case 'get_pricing':
        return handleGetPricing(parameters);
        
      case 'create_booking':
        return handleCreateBooking(parameters);
        
      case 'get_booking':
        return handleGetBooking(parameters);
        
      case 'cancel_booking':
        return handleCancelBooking(parameters);
        
      case 'get_locations':
        return handleGetLocations();
        
      case 'get_villa_details':
        return handleGetVillaDetails(parameters);
        
      default:
        return {
          success: false,
          message: "I'm sorry, I didn't understand that. I can help you search villas, check availability, get pricing, make bookings, or check existing reservations. What would you like to do?",
          suggestions: [
            "Find me a beachfront villa in Goa for 6 people",
            "What villas are available in Lonavala next weekend?",
            "How much does The Ocean View Estate cost for 3 nights?",
            "I want to book a villa for my family reunion"
          ]
        };
    }
  } catch (error) {
    console.error('❌ Voice Agent Error:', error);
    return {
      success: false,
      message: "I apologize, I encountered an error processing your request. Please try again or contact our support team.",
      error: error.message
    };
  }
}

/**
 * Handle villa search requests
 */
function handleSearchVillas(params) {
  const criteria = {
    location: params.location,
    guests: params.guests,
    bedrooms: params.bedrooms,
    max_budget: params.max_budget,
    amenities: params.amenities,
    type: params.type
  };
  
  const results = mockDB.searchVillas(criteria);
  
  if (results.length === 0) {
    return {
      success: true,
      message: `I couldn't find any villas matching your criteria. Would you like me to search with different parameters?`,
      villas: [],
      total_count: 0
    };
  }
  
  // Format response for voice
  const topVillas = results.slice(0, 3);
  let message = `I found ${results.length} villa${results.length !== 1 ? 's' : ''} for you. `;
  
  if (topVillas.length > 0) {
    message += "Here are the best options:\n\n";
    topVillas.forEach((villa, index) => {
      message += `${index + 1}. ${villa.name} in ${villa.location}\n`;
      message += `   ${villa.bedrooms} bedrooms, up to ${villa.max_guests} guests\n`;
      message += `   ₹${villa.price_per_night.toLocaleString()} per night\n`;
      message += `   ${villa.highlights[0]}\n\n`;
    });
  }
  
  message += "Would you like more details about any of these villas, or would you like me to check availability for specific dates?";
  
  return {
    success: true,
    message,
    villas: topVillas.map(v => ({
      id: v.id,
      name: v.name,
      location: v.location,
      region: v.region,
      type: v.type,
      bedrooms: v.bedrooms,
      max_guests: v.max_guests,
      price_per_night: v.price_per_night,
      price_category: v.price_category,
      highlights: v.highlights.slice(0, 2),
      ideal_for: v.ideal_for,
      pet_friendly: v.pet_friendly,
      pool_type: v.pool_type
    })),
    total_count: results.length
  };
}

/**
 * Handle availability check
 */
function handleCheckAvailability(params) {
  const { villa_id, check_in, check_out } = params;
  
  if (!villa_id) {
    return {
      success: false,
      message: "Please tell me which villa you'd like to check availability for.",
      available: false
    };
  }
  
  const availability = mockDB.getVillaAvailability(villa_id);
  
  if (!availability) {
    return {
      success: false,
      message: "I couldn't find that villa. Could you please check the villa name or ID?",
      available: false
    };
  }
  
  let message = "";
  
  if (availability.next_available) {
    message = `${availability.villa_name} is available from ${availability.next_available}. `;
    message += `I found ${availability.available_dates_count} available dates in the next 90 days.\n\n`;
    
    if (availability.special_offers.length > 0) {
      message += "Special offers available:\n";
      availability.special_offers.forEach(offer => {
        message += `• ${offer.name}: ${offer.description}\n`;
      });
    }
    
    if (check_in && check_out) {
      // Check specific dates
      const isAvailable = checkSpecificDates(villa_id, check_in, check_out);
      if (isAvailable) {
        message += `\nGood news! The villa is available from ${check_in} to ${check_out}.`;
      } else {
        message += `\nUnfortunately, the villa is not available for ${check_in} to ${check_out}. The next available dates are ${availability.next_available}.`;
      }
    }
  } else {
    message = `${availability.villa_name} is fully booked for the next 90 days. Would you like me to suggest similar villas that are available?`;
  }
  
  return {
    success: true,
    message,
    villa_id,
    next_available: availability.next_available,
    available_count: availability.available_dates_count,
    special_offers: availability.special_offers,
    pricing: {
      weekend_rate: availability.weekend_rate,
      peak_season_rate: availability.peak_season_rate
    }
  };
}

/**
 * Handle pricing requests
 */
function handleGetPricing(params) {
  const { villa_id, check_in, check_out, guests } = params;
  
  if (!villa_id || !check_in || !check_out || !guests) {
    return {
      success: false,
      message: "To calculate pricing, I need the villa name, check-in date, check-out date, and number of guests. Could you provide these details?",
      pricing: null
    };
  }
  
  const pricing = mockDB.calculatePricing(villa_id, check_in, check_out, guests);
  
  if (!pricing.success) {
    return {
      success: false,
      message: pricing.error || "I couldn't calculate the pricing. Please check the dates and try again.",
      pricing: null
    };
  }
  
  let message = `Here's the pricing for ${pricing.villa_name}:\n\n`;
  message += `📅 Duration: ${pricing.nights} night${pricing.nights > 1 ? 's' : ''}\n`;
  message += `👥 Guests: ${pricing.guests}\n\n`;
  message += `💰 Base Price: ₹${pricing.base_price.toLocaleString()}\n`;
  
  if (pricing.discounts.length > 0) {
    message += `\n🎉 Discounts Applied:\n`;
    pricing.discounts.forEach(d => {
      message += `   • ${d.name}: -₹${d.amount.toLocaleString()}\n`;
    });
    message += `   Total Discount: -₹${pricing.discount_total.toLocaleString()}\n`;
  }
  
  message += `\n📊 Subtotal: ₹${pricing.subtotal.toLocaleString()}\n`;
  message += `📝 Taxes (18% GST): ₹${pricing.taxes.toLocaleString()}\n`;
  message += `💵 Total: ₹${pricing.total.toLocaleString()}\n`;
  message += `👤 Per Person: ₹${pricing.per_person.toLocaleString()}\n\n`;
  message += `Would you like to proceed with the booking?`;
  
  return {
    success: true,
    message,
    pricing: {
      villa_name: pricing.villa_name,
      nights: pricing.nights,
      guests: pricing.guests,
      base_price: pricing.base_price,
      discounts: pricing.discounts,
      discount_total: pricing.discount_total,
      subtotal: pricing.subtotal,
      taxes: pricing.taxes,
      total: pricing.total,
      per_person: pricing.per_person,
      currency: 'INR'
    }
  };
}

/**
 * Handle booking creation
 */
function handleCreateBooking(params) {
  const { villa_id, guest_name, email, phone, check_in, check_out, guests, special_requests } = params;
  
  // Validate required fields
  const missing = [];
  if (!villa_id) missing.push('villa');
  if (!guest_name) missing.push('your name');
  if (!email) missing.push('email');
  if (!phone) missing.push('phone');
  if (!check_in) missing.push('check-in date');
  if (!check_out) missing.push('check-out date');
  if (!guests) missing.push('number of guests');
  
  if (missing.length > 0) {
    return {
      success: false,
      message: `To complete the booking, I still need: ${missing.join(', ')}. Could you please provide these details?`,
      booking: null
    };
  }
  
  const result = mockDB.createBooking({
    villa_id,
    guest_name,
    email,
    phone,
    check_in,
    check_out,
    guests: parseInt(guests),
    special_requests
  });
  
  if (!result.success) {
    return {
      success: false,
      message: result.error || "Booking failed. Please try again.",
      booking: null
    };
  }
  
  const booking = result.booking;
  let message = `🎉 Excellent! Your booking is confirmed!\n\n`;
  message += `📋 Booking ID: ${booking.booking_id}\n`;
  message += `🏡 Villa: ${booking.villa_name}\n`;
  message += `📅 Dates: ${booking.check_in} to ${booking.check_out} (${booking.nights} nights)\n`;
  message += `👥 Guests: ${booking.guests}\n`;
  message += `💰 Total: ₹${booking.pricing.total.toLocaleString()}\n\n`;
  message += `📧 A confirmation email will be sent to ${booking.email} shortly.\n`;
  message += `📞 For any changes, please quote your booking ID: ${booking.booking_id}\n\n`;
  message += `Check-in time: 2:00 PM | Check-out time: 11:00 AM\n`;
  message += `We look forward to hosting you at SaffronStays!`;
  
  return {
    success: true,
    message,
    booking: {
      booking_id: booking.booking_id,
      villa_name: booking.villa_name,
      check_in: booking.check_in,
      check_out: booking.check_out,
      nights: booking.nights,
      guests: booking.guests,
      total: booking.pricing.total,
      status: booking.status
    }
  };
}

/**
 * Handle get booking request
 */
function handleGetBooking(params) {
  const { booking_id } = params;
  
  if (!booking_id) {
    return {
      success: false,
      message: "Please provide your booking ID so I can look it up.",
      booking: null
    };
  }
  
  const booking = mockDB.getBooking(booking_id);
  
  if (!booking) {
    return {
      success: false,
      message: `I couldn't find a booking with ID ${booking_id}. Please check the ID and try again.`,
      booking: null
    };
  }
  
  let message = `Here are the details for booking ${booking.booking_id}:\n\n`;
  message += `🏡 Villa: ${booking.villa_name}\n`;
  message += `📊 Status: ${booking.status.toUpperCase()}\n`;
  message += `📅 Dates: ${booking.check_in} to ${booking.check_out}\n`;
  message += `👤 Guest: ${booking.guest_name}\n`;
  message += `💰 Total: ₹${booking.pricing.total.toLocaleString()}\n`;
  message += `💳 Payment: ${booking.payment_status}\n\n`;
  
  if (booking.status === 'confirmed') {
    message += `✅ Your booking is confirmed! Check-in is at 2:00 PM and check-out at 11:00 AM.`;
  } else if (booking.status === 'cancelled') {
    message += `❌ This booking was cancelled on ${booking.cancelled_at}.`;
  }
  
  return {
    success: true,
    message,
    booking
  };
}

/**
 * Handle cancellation
 */
function handleCancelBooking(params) {
  const { booking_id } = params;
  
  if (!booking_id) {
    return {
      success: false,
      message: "Please provide the booking ID you'd like to cancel.",
      cancelled: false
    };
  }
  
  const result = mockDB.cancelBooking(booking_id);
  
  if (!result.success) {
    return {
      success: false,
      message: result.error || "Cancellation failed. Please contact support.",
      cancelled: false
    };
  }
  
  const message = `✅ ${result.message}\n\n` +
    `💰 Refund Amount: ₹${result.refund_amount.toLocaleString()}\n` +
    `The refund will be processed within 5-7 business days to your original payment method.`;
  
  return {
    success: true,
    message,
    cancelled: true,
    refund_amount: result.refund_amount
  };
}

/**
 * Handle get locations
 */
function handleGetLocations() {
  const locations = ["Goa", "Alibaug", "Lonavala", "Karjat", "Kamshet", "Pawna", "Nashik"];
  
  let message = "We have beautiful villas in these locations:\n\n";
  locations.forEach((loc, index) => {
    message += `${index + 1}. ${loc}\n`;
  });
  
  message += "\nEach location offers unique experiences. Which location interests you?";
  
  return {
    success: true,
    message,
    locations
  };
}

/**
 * Handle get villa details
 */
function handleGetVillaDetails(params) {
  const { villa_id } = params;
  
  if (!villa_id) {
    return {
      success: false,
      message: "Please specify which villa you'd like details about.",
      villa: null
    };
  }
  
  // Get villa from inventory
  const fs = require('fs');
  const inventory = JSON.parse(fs.readFileSync('./villa_inventory.json', 'utf8'));
  const villa = inventory.villas.find(v => v.id === villa_id);
  
  if (!villa) {
    return {
      success: false,
      message: "I couldn't find that villa. Could you check the name or ID?",
      villa: null
    };
  }
  
  let message = `Here are the details for ${villa.name}:\n\n`;
  message += `📍 Location: ${villa.location}, ${villa.region}\n`;
  message += `🏠 Type: ${villa.type}\n`;
  message += `🛏️ Bedrooms: ${villa.bedrooms}\n`;
  message += `👥 Max Guests: ${villa.max_guests}\n`;
  message += `💰 Price: ₹${villa.price_per_night.toLocaleString()} per night (${villa.price_category})\n\n`;
  
  message += `✨ Highlights:\n`;
  villa.highlights.forEach(h => {
    message += `• ${h}\n`;
  });
  
  message += `\n🏊 Amenities:\n`;
  villa.amenities.forEach(a => {
    message += `• ${a}\n`;
  });
  
  message += `\n🎯 Perfect for: ${villa.ideal_for.join(', ')}\n`;
  message += `🐾 Pet Friendly: ${villa.pet_friendly ? 'Yes' : 'No'}\n`;
  message += `👴 Senior Friendly: ${villa.senior_friendly ? 'Yes' : 'No'}\n\n`;
  message += `Would you like to check availability or get pricing for this villa?`;
  
  return {
    success: true,
    message,
    villa
  };
}

/**
 * Check specific dates availability
 */
function checkSpecificDates(villaId, checkIn, checkOut) {
  const villaData = mockDB.villaAvailability.get(villaId);
  if (!villaData) return false;
  
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  
  for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    const slot = villaData.availability.find(a => a.date === dateStr);
    if (!slot || !slot.available) {
      return false;
    }
  }
  
  return true;
}

module.exports = {
  handleVoiceAgentRequest
};