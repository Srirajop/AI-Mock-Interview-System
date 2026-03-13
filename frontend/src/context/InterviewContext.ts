import { createContext, useContext, Dispatch, SetStateAction } from 'react';

export interface Question {
  id: number;
  question: string;
  type: string;
  skill_area: string;
}

export interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  skills: string[];
  summary: string;
}

export interface InterviewData {
  sessionId: string;
  candidateName: string;
  parsedData: ParsedResume;
  questions: Question[];
  totalQuestions: number;
}

export interface InterviewContextType {
  interviewData: InterviewData | null;
  setInterviewData: Dispatch<SetStateAction<InterviewData | null>>;
}

export const InterviewContext = createContext<InterviewContextType>({
  interviewData: null,
  setInterviewData: () => {},
});

export const useInterview = () => useContext(InterviewContext);
