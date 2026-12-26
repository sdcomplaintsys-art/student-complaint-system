export type UserRole = 'student' | 'admin';

export interface User {
  id: string;
  identifier: string; // Student ID ama Admin Username
  full_name: string;
  password?: string;
  role: UserRole;
  created_at: string;
  department_access?: string; // Tusaale: 'all' ama 'exams,finance'
  can_manage_users?: boolean;
}

export type TicketCategory = 'exams' | 'finance' | 'general';
export type TicketStatus = 'pending' | 'ongoing' | 'resolved' | 'rejected';

export interface Ticket {
  id: string;
  student_id: string;
  title: string;
  category: TicketCategory;
  status: TicketStatus;
  secret_code?: string | null;
  class_name?: string | null;
  is_anonymous: boolean;
  optional_name?: string | null;
  optional_student_id?: string | null;
  created_at: string;
  updated_at: string;
  // Xogta ardayga haddii la soo raaciyo
  hidden_by_student?: boolean;
  hidden_by_admin?: boolean;
  users?: {
    full_name: string;
    identifier: string;
  };
}

export interface Message {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_role: UserRole;
  message_text: string;
  created_at: string;
}