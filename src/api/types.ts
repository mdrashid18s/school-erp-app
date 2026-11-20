// Shapes of the School ERP API answers this app uses (checked against the live API, St. Mary's demo school).

export type School = { name: string; short_name: string | null; logo_url: string | null; locale: string; address: string | null };

/** One of a parent's children, as /me lists them. */
export type Kid = {
  id: string;
  admission_no: string;
  name: string;
  first_name: string;
  last_name: string | null;
  full_name_hi: string | null;
  relation: string | null;
  can_pay_fees: boolean;
  class_name: string | null;
  section_name: string | null;
  roll_no: number | null;
};

export type Me = {
  id: string;
  kind: "staff" | "guardian" | "student";
  must_reset_password: boolean;
  /** When this login ends (ISO time); the app signs out then. */
  token_expires_at?: string | null;
  roles: string[];
  phone: string | null;
  email: string | null;
  profile: {
    id: string;
    admission_no?: string;
    name: string;
    class_name?: string | null;
    section_name?: string | null;
    // A parent's own details (My Profile).
    full_name_hi?: string | null;
    phone?: string | null;
    whatsapp?: string | null;
    email?: string | null;
    occupation?: string | null;
    address?: string | null;
  } | null;
  /** Parents only: their children (this year's class, section and roll no.). */
  children?: Kid[];
};

export type Entitlements = { status: string; read_only: boolean; modules: string[]; features: string[] };

// ---------------------------------------------------------------- parent

export type ParentHomeCard = {
  id: string;
  name: string;
  first_name: string;
  class_label: string | null;
  attendance?: { today: string | null; marked_at: string | null; percent: number | null };
  fees?: { balance_paise: number; overdue_paise: number; next: { name: string | null; due_on: string; balance_paise: number; status: string; overdue_days: number; late_fine_paise: number } | null };
  homework: Homework[];
  /** Current homework the child has not ticked done (the list above holds only the newest two). */
  homework_pending?: number;
  notice: NoticeBrief | null;
  result?: { term_id: string; name: string; percent: number; rank: number | null; class_size: number | null } | null;
};
export type ParentHome = {
  children: ParentHomeCard[];
  total_due_paise: number;
  absent_today: number;
  session?: string;
  school_day?: { is_open: boolean; holiday: string | null };
};

export type FeeItem = { id: string; head: string; kind: string; amount_paise: number; concession_paise: number; paid_paise: number; balance_paise: number };
export type FeeGroup = {
  installment_id: string | null;
  name: string | null;
  seq: number;
  due_on: string;
  items: FeeItem[];
  net_paise: number;
  paid_paise: number;
  balance_paise: number;
  concession_paise: number;
  status: "paid" | "overdue" | "upcoming";
  overdue_days: number;
  receipts: { id: string; receipt_no: string; issued_at: string; mode: string }[];
};
export type FeeTotals = { year_total_paise: number; paid_paise: number; balance_paise: number; overdue_paise: number; upcoming_paise: number; concession_paise: number };
export type ChildFees = {
  student_id: string;
  name: string;
  can_pay: boolean;
  year: { id: string; name: string };
  installments: FeeGroup[];
  totals: FeeTotals;
  receipts: { id: string; receipt_no: string; total_paise: number; issued_at: string; mode: string }[];
};
export type ParentFees = { children: ChildFees[]; total_due_paise: number };
export type PayStart = { payment_id: string; amount_paise: number; url: string | null; gateway_ref?: string | null; simulated?: boolean };
export type Payment = { id: string; status: "pending" | "captured" | "failed" | "expired" | string; amount_paise: number; receipts: { id: string; receipt_no: string; student_id: string; total_paise: number }[] };

export type Receipt = {
  id: string;
  receipt_no: string;
  status: "issued" | "cancelled";
  issued_at: string;
  cancel_reason: string | null;
  school: { name: string; address: string | null; phone: string | null };
  student: { id: string; name: string; admission_no: string; class: string | null; roll_no: number | null };
  payment: { mode: string; reference: string | null };
  lines: { head: string; kind: string; installment: string | null; amount_paise: number; concession_paise: number }[];
  total_paise: number;
  received_by: string | null;
  concession_note: string | null;
};

export type AttendanceDay = { date: string; day: number; weekday: number; code: string; note: string | null };
export type AttendanceMonth = {
  month: string;
  summary: { session_percent: number | null; session_present: number; session_days: number; month_present: number; month_days: number; absent_days: number; last_absent: string | null };
  days: AttendanceDay[];
  absences: { date: string; note: string | null }[];
};

export type Guardian = { id: string; name: string; phone: string; relation: string; is_primary: boolean; is_me: boolean };

export type Homework = {
  id: string;
  subject: string;
  title: string;
  details: string | null;
  due_on: string;
  created_at: string;
  pdf_required: boolean;
  teacher: string | null;
  done: boolean;
  done_at: string | null;
  remark: string | null;
  submission: { name: string; size_bytes: number; submitted_at: string } | null;
};

export type NoticeBrief = { id: string; kind: string; title: string; body: string; sent_at: string };

export type Period = { period_no: number; starts_at: string; ends_at: string };
export type Slot = { id: string; weekday: number; period_no: number; subject: string; staff: string | null; room: string | null; substitute: string | null };
export type Week = { periods: Period[]; slots: Slot[]; today: number };

export type StudentHome = {
  session: string;
  school_day: { is_open: boolean; holiday: string | null };
  name: string;
  first_name: string;
  admission_no: string;
  roll_no: number | null;
  class_label: string;
  homework_left: number;
  homework_due: Homework[];
  notices: NoticeBrief[];
  attendance: { total_days: number; present_days: number; percent: number | null; today_status: string };
  recent_result: { term_name: string; percent: number; grade: string } | null;
};

export type ResultTerm = {
  id: string; name: string; year: string; starts_on: string | null; ends_on: string | null; published_at: string; percent: number | null; grade: string | null; rank: number | null; result: string | null;
  /** Marks scored and the marks there were in this exam (an older server leaves them out). */
  total?: number | null; max?: number | null;
};
export type ReportCard = {
  term: { id: string; name: string };
  year: string;
  school: { name: string; board: string | null; logo_url: string | null };
  student: { name: string; admission_no: string; class: string; roll_no: number | null; father: string | null };
  subjects: { subject_id: string; subject: string; max: number; marks: number | null; grade: string | null; passed: boolean | null; absent: boolean }[];
  total: number;
  max: number;
  percent: number;
  grade: string;
  rank: number | null;
  class_size: number;
  result: string;
  class_average: number | null;
  attendance: { present: number; days: number } | null;
  remark: string | null;
};
export type Results = { terms: ResultTerm[]; card: ReportCard | null };

export type Notice = NoticeBrief & { priority: string; is_read: boolean; sender: { name: string | null; role: string } | null; system: boolean; has_attachment: boolean };
export type NoticeSummary = {
  personal: { unread: number; total: number; latest: Notice[] };
  general: { unread: number; total: number; latest: Notice[] };
};

export type StudentProfile = {
  student: { admission_no: string; first_name: string; last_name: string | null; full_name_hi: string | null; date_of_birth: string; gender: string; blood_group: string | null; previous_school: string | null; admitted_on: string };
  current: { class_label: string; roll_no: number | null } | null;
  guardians: { id: string; full_name: string; phone: string; email: string | null; address: string | null; relation: string; is_primary_contact: boolean }[];
  user: { phone: string | null; email: string | null };
};

export type QueryTopic = "general" | "fees" | "academics" | "transport" | "documents" | "other";
export type QueryRow = {
  id: string;
  topic: QueryTopic;
  /** Which child the question is about (a parent with several children sees the name). */
  student?: { id: string; name: string; admission_no: string; class: string | null };
  subject: string;
  status: "open" | "answered" | "closed";
  created_at: string;
  last_message_at: string;
  last_message: string | null;
  last_from_school: boolean;
};
export type QueryThread = QueryRow & { messages: { id: string; body: string; from_school: boolean; created_at: string; by: string | null }[] };