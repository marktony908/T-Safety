import emailjs from 'emailjs-com';

// Initialize EmailJS (you'll need to set up your EmailJS account)
const SERVICE_ID = 'your_service_id';
const TEMPLATE_ID = 'your_template_id';
const USER_ID = 'your_user_id';

export const sendEmergencyContactEmail = async (contactData, userData) => {
  try {
    const templateParams = {
      to_name: contactData.name,
      to_email: contactData.email,
      from_name: userData.name,
      from_email: userData.email,
      relationship: contactData.relationship,
      message: `You have been added as an emergency contact by ${userData.name} on T-Safety. This means they trust you to be notified in case of emergencies. You can now receive safety alerts and location updates from ${userData.name} when needed.`
    };

    const result = await emailjs.send(
      SERVICE_ID,
      TEMPLATE_ID,
      templateParams,
      USER_ID
    );

    return { success: true, result };
  } catch (error) {
    console.error('Email sending failed:', error);
    return { success: false, error };
  }
};

export const sendLocationAlert = async (contacts, userLocation, message) => {
  try {
    const promises = contacts.map(contact => {
      const templateParams = {
        to_name: contact.name,
        to_email: contact.email,
        user_location: userLocation,
        alert_message: message,
        timestamp: new Date().toLocaleString()
      };

      return emailjs.send(SERVICE_ID, 'location_alert_template', templateParams, USER_ID);
    });

    await Promise.all(promises);
    return { success: true };
  } catch (error) {
    console.error('Location alert sending failed:', error);
    return { success: false, error };
  }
};