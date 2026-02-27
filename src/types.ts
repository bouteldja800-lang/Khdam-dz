export type Role = 'client' | 'pro' | null;
export type Language = 'ar' | 'fr' | 'en';

export interface User {
  id: string;
  phone: string;
  name: string;
  dob: string;
  role: Role;
  verified: boolean;
  language: Language;
  avatar?: string;
  lat?: number;
  lng?: number;
  profession?: string;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  type: 'text' | 'voice' | 'location';
  timestamp: string;
}

export interface FeedPost {
  id: string;
  pro_id: string;
  pro_name: string;
  pro_avatar?: string;
  image_url: string;
  description: string;
  created_at: string;
}

export interface Job {
  id: string;
  client_id: string;
  pro_id?: string;
  title: string;
  description: string;
  status: 'pending' | 'accepted' | 'completed';
  price?: number;
  lat: number;
  lng: number;
  created_at: string;
}
