const axios = require('axios');

class ChatwootClient {
  constructor(config) {
    this.baseUrl = config.baseUrl;
    this.apiToken = config.apiToken;
    this.accountId = config.accountId;
    this.inboxId = config.inboxId;
    
    // Cache contact -> conversation mapping
    this.contactMap = new Map(); // phone -> { contactId, conversationId }
    
    this.api = axios.create({
      baseURL: `${this.baseUrl}/api/v1/accounts/${this.accountId}`,
      headers: {
        'api_access_token': this.apiToken,
        'Content-Type': 'application/json',
      },
    });
  }

  async forwardMessage(msg) {
    const { senderPhone, senderName, text, senderId } = msg;
    
    // Get or create contact + conversation
    let mapping = this.contactMap.get(senderPhone);
    
    if (!mapping) {
      mapping = await this.getOrCreateContactConversation(senderPhone, senderName, senderId);
      this.contactMap.set(senderPhone, mapping);
    }

    // Send message to the conversation
    await this.sendMessageToConversation(mapping.conversationId, text);
    
    console.log(`[Chatwoot] Forwarded message from ${senderName} (${senderPhone}) to conversation #${mapping.conversationId}`);
  }

  async getOrCreateContactConversation(phone, name, jid) {
    // Search for existing contact by phone
    let contact = await this.findContactByPhone(phone);
    
    if (!contact) {
      // Create new contact
      contact = await this.createContact(phone, name);
    }

    // Find existing open conversation for this contact in our inbox
    let conversation = await this.findOpenConversation(contact.id);
    
    if (!conversation) {
      // Create new conversation
      conversation = await this.createConversation(contact.id, jid);
    }

    return {
      contactId: contact.id,
      conversationId: conversation.id,
    };
  }

  async findContactByPhone(phone) {
    try {
      const res = await this.api.get('/contacts/search', {
        params: { q: phone, include_contacts: true },
      });
      
      const contacts = res.data?.payload || [];
      return contacts.find(c => 
        c.phone_number?.includes(phone) || 
        c.identifier === phone
      ) || null;
    } catch (err) {
      console.error('[Chatwoot] Search contact error:', err.response?.data || err.message);
      return null;
    }
  }

  async createContact(phone, name) {
    try {
      const res = await this.api.post('/contacts', {
        name: name || phone,
        phone_number: `+${phone}`,
        identifier: phone,
        inbox_id: this.inboxId,
      });
      
      console.log(`[Chatwoot] Created contact: ${name} (${phone}), ID: ${res.data?.payload?.contact?.id}`);
      return res.data?.payload?.contact;
    } catch (err) {
      // If contact exists with this identifier, fetch it
      if (err.response?.status === 422) {
        console.log(`[Chatwoot] Contact already exists, searching...`);
        const existing = await this.findContactByPhone(phone);
        if (existing) return existing;
      }
      console.error('[Chatwoot] Create contact error:', err.response?.data || err.message);
      throw err;
    }
  }

  async findOpenConversation(contactId) {
    try {
      const res = await this.api.get(`/contacts/${contactId}/conversations`);
      const conversations = res.data?.payload || [];
      
      // Find open conversation in our WhatsApp inbox
      return conversations.find(c => 
        c.inbox_id === parseInt(this.inboxId) && 
        c.status !== 'resolved'
      ) || null;
    } catch (err) {
      console.error('[Chatwoot] Find conversation error:', err.response?.data || err.message);
      return null;
    }
  }

  async createConversation(contactId, sourceId) {
    try {
      const res = await this.api.post('/conversations', {
        contact_id: contactId,
        inbox_id: this.inboxId,
        source_id: sourceId,
        status: 'open',
      });
      
      console.log(`[Chatwoot] Created conversation #${res.data?.id} for contact ${contactId}`);
      return res.data;
    } catch (err) {
      console.error('[Chatwoot] Create conversation error:', err.response?.data || err.message);
      throw err;
    }
  }

  async sendMessageToConversation(conversationId, content) {
    try {
      const res = await this.api.post(`/conversations/${conversationId}/messages`, {
        content: content,
        message_type: 'incoming',
        private: false,
      });
      
      return res.data;
    } catch (err) {
      console.error('[Chatwoot] Send message error:', err.response?.data || err.message);
      throw err;
    }
  }
}

module.exports = { ChatwootClient };
