#!/usr/bin/env node
/**
 * Extract leads from ElevenLabs conversations for SaffronStays
 */

const API_KEY = 'sk_04df1fa3d2cb829ba814e1cfc4e7fcacfb8cf1cc2d5b7b46';
const AGENT_ID = 'agent_6701krd3t2ezeyyr4ezd0ywd1rw3';

const POSITIVE_WORDS = [
  'interested', 'book', 'booking', 'reserve', 'confirm', 'yes', 'sure', 'okay', 'ok', 'great', 'good', 'wonderful', 'perfect', 'excellent', 'amazing', 'love', 'like', 'want', 'need', 'looking for', 'show me', 'tell me', 'details', 'how much', 'price', 'available', 'when', 'where', 'interested in', 'planning', 'trip', 'vacation', 'stay', 'visit', 'coming', 'arriving', 'checking in', 'celebration', 'birthday', 'anniversary', 'wedding', 'family', 'group', 'guests', 'people', 'rooms', 'bedrooms'
];

const NEGATIVE_WORDS = [
  'not interested', 'no need', 'too expensive', 'costly', 'cancel', 'cancelled', 'rejected', 'declined', 'problem', 'issue', 'complaint', 'bad', 'poor', 'disappointed', 'frustrated', 'not working', 'wrong', 'mistake', 'unhappy', 'terrible', 'worst', 'horrible', 'never again', 'waste', 'refund'
];

function analyzeSentiment(transcript) {
  const text = transcript.toLowerCase();
  let positive = 0;
  let negative = 0;
  
  POSITIVE_WORDS.forEach(word => {
    const regex = new RegExp(word, 'g');
    const matches = text.match(regex);
    if (matches) positive += matches.length;
  });
  
  NEGATIVE_WORDS.forEach(word => {
    const regex = new RegExp(word, 'g');
    const matches = text.match(regex);
    if (matches) negative += matches.length;
  });
  
  const total = positive + negative;
  if (total === 0) return { sentiment: 'NEUTRAL', score: 0.5, positive, negative };
  
  const score = positive / total;
  
  if (score >= 0.6) return { sentiment: 'POSITIVE', score, positive, negative };
  if (score <= 0.4) return { sentiment: 'NEGATIVE', score, positive, negative };
  return { sentiment: 'NEUTRAL', score, positive, negative };
}

function extractName(transcript) {
  const patterns = [
    /my name is ([A-Za-z\s]+?)(?:\.|,|;|$|and|my|phone)/i,
    /this is ([A-Za-z\s]+?)(?:\.|,|;|$|speaking)/i,
    /i am ([A-Za-z\s]+?)(?:\.|,|;|$|from|and)/i,
    /name['\s]*(?:is|[:\-])\s*([A-Za-z\s]+?)(?:\.|,|;|$)/i
  ];
  
  for (const pattern of patterns) {
    const match = transcript.match(pattern);
    if (match) {
      return match[1].trim().replace(/^\s+|\s+$/g, '').split(' ').slice(0, 2).join(' ');
    }
  }
  return null;
}

function extractPhone(transcript) {
  const phonePatterns = [
    /(\d{10})/,
    /(\d{5}\s\d{5})/,
    /(\d{3}[-.\s]\d{3}[-.\s]\d{4})/,
    /(\+91\s?\d{10})/,
    /(\d{4}\s\d{3}\s\d{3})/,
    /(\d{3}-\d{4}-\d{3})/,
    /(\d{3}\s\d{4}\s\d{3})/
  ];
  
  for (const pattern of phonePatterns) {
    const match = transcript.match(pattern);
    if (match) {
      return match[1].replace(/\s|-/g, '');
    }
  }
  return null;
}

function extractLocation(transcript) {
  const locations = [
    'Goa', 'Alibaug', 'Alibag', 'Lonavala', 'Karjat', 'Kamshet', 'Pawna', 
    'Nashik', 'Panchgani', 'Mahableshwar', 'Mahabaleshwar', 'Matheran',
    'Himachal', 'Manali', 'Shimla', 'Kasauli', 'Kullu', 'Tirthan',
    'Uttarakhand', 'Dehradun', 'Mussoorie', 'Nainital', 'Bhimtal',
    'Karnataka', 'Bangalore', 'Mysore', 'Coorg', 'Chikmagalur',
    'Tamil Nadu', 'Ooty', 'Kodaikanal',
    'Rajasthan', 'Jaipur', 'Udaipur',
    'Kerala', 'Cochin', 'Kochi'
  ];
  
  const text = transcript.toLowerCase();
  for (const loc of locations) {
    if (text.includes(loc.toLowerCase())) {
      return loc;
    }
  }
  return null;
}

function extractGuests(transcript) {
  const patterns = [
    /(\d+)\s*(?:people|guests|persons|adults|pax)/i,
    /for\s+(\d+)\s*(?:people|guests|persons|adults)/i,
    /group of (\d+)/i,
    /(\d+)\s+(?:of us|in our group)/i
  ];
  
  for (const pattern of patterns) {
    const match = transcript.match(pattern);
    if (match) {
      return parseInt(match[1]);
    }
  }
  return null;
}

function extractDates(transcript) {
  const datePatterns = [
    /(\d{1,2})(?:st|nd|rd|th)?\s+(?:May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(?:to|till|until|through)\s+(\d{1,2})(?:st|nd|rd|th)?\s+(?:May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*/i,
    /from\s+(\d{1,2})(?:st|nd|rd|th)?\s+(?:May|June|July|August|September|October|November|December)\s+(?:to|till|until)\s+(\d{1,2})(?:st|nd|rd|th)?/i,
    /(\d{1,2})(?:st|nd|rd|th)?\s*-\s*(\d{1,2})(?:st|nd|rd|th)?\s+(?:May|June|July|August|September|October|November|December)/i,
    /(?:May|June|July|August|September|October|November|December)\s+(\d{1,2})\s+(?:to|till|until)\s+(?:May|June|July|August|September|October|November|December)\s+(\d{1,2})/i
  ];
  
  for (const pattern of datePatterns) {
    const match = transcript.match(pattern);
    if (match) {
      return `${match[1]} - ${match[2]}`;
    }
  }
  
  // Simple month detection
  const monthMatch = transcript.match(/(May|June|July|August|September|October)/i);
  if (monthMatch) {
    return `In ${monthMatch[1]}`;
  }
  
  return null;
}

function extractBudget(transcript) {
  const lowerText = transcript.toLowerCase();
  
  // First check for no constraint patterns
  if (lowerText.includes('no budget constraint') || lowerText.includes('budget is not a constraint') || lowerText.includes('money is not an issue') || lowerText.includes('budget not a constraint') || lowerText.includes('not a constraint')) {
    return 'No Constraint (Ultra-Luxury)';
  }
  
  const budgetPatterns = [
    /budget.*?\d{4,}/i,
    /(?:rs|₹|inr|rupees?)\s*\.?\d{4,}/i,
    /(?:under|below|less than|up to)\s+(?:rs|₹|inr)?\s*\.?\d{4,}/i,
    /(?:around|about|approximately)\s+(?:rs|₹|inr)?\s*\.?\d{4,}/i,
    /\d{4,}\s*(?:per night|\/night|per day)/i
  ];
  
  for (const pattern of budgetPatterns) {
    const match = transcript.match(pattern);
    if (match) {
      const numMatch = match[0].match(/\d{4,}/);
      if (numMatch) {
        return `₹${numMatch[0]}`;
      }
    }
  }
  return null;
}

function extractVillaName(transcript) {
  const villaPatterns = [
    /(?:about|details of|tell me about|show me|interested in)\s+["']?([A-Za-z\s]+(?:Villa|Estate|House|Home|Cottage|Bungalow))["']?/i,
    /(?:villa|estate)\s+(?:named|called)\s+["']?([A-Za-z\s]+)["']?/i,
    /(?:the\s+)?([A-Za-z\s]+(?:View|Estate|Villa|House))\s+(?:in|at|near)/i
  ];
  
  for (const pattern of villaPatterns) {
    const match = transcript.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }
  return null;
}

async function fetchConversations() {
  const response = await fetch(`https://api.elevenlabs.io/v1/convai/conversations?agent_id=${AGENT_ID}&page_size=100`, {
    headers: {
      'xi-api-key': API_KEY
    }
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch conversations: ${response.status}`);
  }
  
  const data = await response.json();
  return data.conversations || [];
}

async function fetchTranscript(conversationId) {
  const response = await fetch(`https://api.elevenlabs.io/v1/convai/conversations/${conversationId}`, {
    headers: {
      'xi-api-key': API_KEY
    }
  });
  
  if (!response.ok) {
    return null;
  }
  
  const data = await response.json();
  return data;
}

async function main() {
  console.log('Fetching SaffronStays conversations...');
  
  try {
    const conversations = await fetchConversations();
    console.log(`Found ${conversations.length} conversations`);
    
    const leads = [];
    
    for (let i = 0; i < conversations.length; i++) {
      const conv = conversations[i];
      console.log(`Processing ${i + 1}/${conversations.length}: ${conv.conversation_id}`);
      
      const fullData = await fetchTranscript(conv.conversation_id);
      if (!fullData) continue;
      
      const transcript = fullData.transcript || [];
      const fullText = transcript.map(t => `${t.role}: ${t.message}`).join('\n');
      const userMessages = transcript.filter(t => t.role === 'user').map(t => t.message).join(' ');
      
      const sentiment = analyzeSentiment(fullText);
      const name = extractName(fullText) || extractName(userMessages) || 'Unknown';
      const phone = extractPhone(fullText) || extractPhone(userMessages);
      const location = extractLocation(fullText) || extractLocation(userMessages);
      const guests = extractGuests(userMessages) || extractGuests(fullText);
      const dates = extractDates(userMessages) || extractDates(fullText);
      const budget = extractBudget(userMessages) || extractBudget(fullText);
      const villaName = extractVillaName(userMessages) || extractVillaName(fullText);
      
      // Determine status
      let status = 'NEW';
      if (fullText.toLowerCase().includes('book') || fullText.toLowerCase().includes('confirm') || fullText.toLowerCase().includes('reserve')) {
        status = 'HOT';
      } else if (fullText.toLowerCase().includes('interested') || fullText.toLowerCase().includes('looking') || fullText.toLowerCase().includes('consider')) {
        status = 'WARM';
      } else if (fullText.toLowerCase().includes('not interested') || fullText.toLowerCase().includes('no need')) {
        status = 'COLD';
      }
      
      const lead = {
        id: `ss_${String(i + 1).padStart(4, '0')}`,
        name: name,
        phone: phone,
        location_interest: location,
        dates: dates,
        guests: guests,
        budget_range: budget,
        villa_name: villaName,
        status: status,
        sentiment: sentiment.sentiment,
        sentiment_score: parseFloat(sentiment.score.toFixed(2)),
        sentiment_positive: sentiment.positive,
        sentiment_negative: sentiment.negative,
        call_summary: conv.call_summary_title || 'General Inquiry',
        transcript_summary: fullData.analysis?.transcript_summary || null,
        full_transcript: fullText,
        call_duration: conv.call_duration_secs || 0,
        call_date: new Date((conv.start_time_unix_secs || 0) * 1000).toISOString().split('T')[0],
        conversation_id: conv.conversation_id,
        follow_ups: [],
        documents: [],
        email: null,
        notes: ''
      };
      
      leads.push(lead);
    }
    
    const dashboardData = {
      company: 'SaffronStays',
      generated_at: new Date().toISOString(),
      total_leads: leads.length,
      leads: leads
    };
    
    const fs = require('fs');
    fs.writeFileSync('/root/.openclaw/workspace/saffronstays-crm/public/dashboard_data.json', JSON.stringify(dashboardData, null, 2));
    
    console.log(`\n✅ Successfully extracted ${leads.length} leads!`);
    console.log(`📊 Breakdown:`);
    console.log(`   HOT: ${leads.filter(l => l.status === 'HOT').length}`);
    console.log(`   WARM: ${leads.filter(l => l.status === 'WARM').length}`);
    console.log(`   COLD: ${leads.filter(l => l.status === 'COLD').length}`);
    console.log(`   NEW: ${leads.filter(l => l.status === 'NEW').length}`);
    console.log(`   POSITIVE: ${leads.filter(l => l.sentiment === 'POSITIVE').length}`);
    console.log(`   NEGATIVE: ${leads.filter(l => l.sentiment === 'NEGATIVE').length}`);
    console.log(`\n📁 Data saved to public/dashboard_data.json`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

main();
