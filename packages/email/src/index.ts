export interface AlertConsent { consentedAt: string; unsubscribedAt?: string; }
export function canSendAlert(c: AlertConsent): boolean { return Boolean(c.consentedAt) && !c.unsubscribedAt; }
export function alertEmail(listingTitle: string, suburb: string): { subject: string; body: string } {
  return {
    subject: `Perch: new place in ${suburb}`,
    body: `${listingTitle} in ${suburb} matches your saved search.\n\nYou are receiving this because you consented to Perch alerts. Unsubscribe: {{unsubscribe_url}}`,
  };
}
