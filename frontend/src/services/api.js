import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:7599/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mamamed-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const frenchErrors = {
  'Invalid email or password.': 'Adresse e-mail ou mot de passe invalide.',
  'A valid email and password are required.': 'Une adresse e-mail et un mot de passe valides sont requis.',
  'This account is inactive.': 'Ce compte est inactif.',
  'Account temporarily locked. Try again later.': 'Compte temporairement verrouillé. Réessayez plus tard.',
  'Account temporarily locked for 15 minutes.': 'Compte temporairement verrouillé pendant 15 minutes.',
  'You must change your password before accessing this resource.': 'Vous devez changer votre mot de passe avant d’accéder à cette ressource.',
  'Authentication token is required.': 'Un jeton d’authentification est requis.',
  'Invalid or expired authentication token.': 'Le jeton d’authentification est invalide ou expiré.',
  'You are not authorized to access this resource.': 'Vous n’êtes pas autorisé à accéder à cette ressource.',
  'A valid phone number is required.': 'Un numéro de téléphone valide est requis.',
  'Explicit consent is required to register a mother.': 'Le consentement explicite est obligatoire pour enregistrer une mère.',
  'Mother name is required and must not exceed 150 characters.': 'Le nom de la mère est obligatoire et ne doit pas dépasser 150 caractères.',
  'Provide either an estimated due date or a child birth date, but not both.': 'Indiquez soit la date prévue d’accouchement, soit la date de naissance de l’enfant, mais pas les deux.',
  'Consent channel must be SMS or WHATSAPP.': 'Le canal de consentement doit être SMS ou WhatsApp.',
  'Mother record not found.': 'Dossier de la mère introuvable.',
  'Only planned or postponed visits can be updated.': 'Seules les visites prévues ou reportées peuvent être modifiées.',
  'An upcoming visit cannot be marked attended or absent.': 'Une visite à venir ne peut pas être marquée comme effectuée ou manquée.',
  'The new visit date must be a valid future date.': 'La nouvelle date de visite doit être une date future valide.',
  'Visit not found.': 'Visite introuvable.',
  'Active consent is required before contacting this mother.': 'Un consentement actif est obligatoire avant de contacter cette mère.',
  'This follow-up case is already closed.': 'Ce dossier de suivi est déjà clôturé.',
  'Current password is incorrect.': 'Le mot de passe actuel est incorrect.',
  'New password must contain at least 8 characters.': 'Le nouveau mot de passe doit contenir au moins 8 caractères.',
  'New password must be different from the current password.': 'Le nouveau mot de passe doit être différent du mot de passe actuel.',
  'Current password and new password are required.': 'Le mot de passe actuel et le nouveau mot de passe sont obligatoires.',
  'The child birth date must be valid and within the last 24 months.': 'La date de naissance doit être valide et se situer dans les 24 derniers mois.',
};

export const getErrorMessage = (error) => {
  const message = error?.response?.data?.message || error?.message || 'Request failed. Please try again.';
  const language = localStorage.getItem('mamamed-language') || 'en';
  if (language !== 'fr') return message;
  if (frenchErrors[message]) return frenchErrors[message];
  if (message.startsWith('Outcome must be one of:')) return 'Le résultat doit correspondre à l’une des options proposées.';
  if (message.startsWith('Level must be one of:')) return 'Le moyen de contact doit correspondre à l’une des options proposées.';
  if (message.includes('parameter must be a valid numeric identifier')) return 'L’identifiant fourni est invalide.';
  if (message === 'Network Error') return 'Impossible de joindre le serveur. Vérifiez que l’API est démarrée et accessible.';
  return 'La demande n’a pas pu être traitée. Vérifiez les informations et réessayez.';
};

export default api;
