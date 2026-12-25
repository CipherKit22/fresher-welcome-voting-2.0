export interface CodeCandidate {
  id: string;
  name: string;
  candidateNumber: number;
  major: string;
  year: string;
  gender: 'Male' | 'Female';
  /**
   * Place King & Queen images inside /public/images/
   * Kings: 1_king.jpg .. 7_king.jpg
   * Queens: 1_queen.jpg .. 7_queen.jpg
   */
  image: string;
}

export const CODE_CANDIDATES: CodeCandidate[] = [
  // --- KING CANDIDATES (Male 1..7) ---
  {
    id: 'king-1',
    name: 'Harry Potter',
    candidateNumber: 1,
    major: 'CEIT',
    year: '1st year',
    gender: 'Male',
    image: '/images/1_king.jpg',
  },
  {
    id: 'king-2',
    name: 'Ron Weasley',
    candidateNumber: 2,
    major: 'CEIT',
    year: '1st year',
    gender: 'Male',
    image: '/images/2_king.jpg',
  },
  {
    id: 'king-3',
    name: 'Tom riddle',
    candidateNumber: 3,
    major: 'CEIT',
    year: '1st year',
    gender: 'Male',
    image: '/images/3_king.jpg',
  },
  {
    id: 'king-4',
    name: 'Draco Malfoy',
    candidateNumber: 4,
    major: 'CEIT',
    year: '1st year',
    gender: 'Male',
    image: '/images/4_king.jpg',
  },
  {
    id: 'king-5',
    name: 'Lord Voldemort',
    candidateNumber: 5,
    major: 'CEIT',
    year: '1st year',
    gender: 'Male',
    image: '/images/5_king.jpg',
  },
  {
    id: 'king-6',
    name: 'Fred Weasley',
    candidateNumber: 6,
    major: 'CEIT',
    year: '1st year',
    gender: 'Male',
    image: '/images/6_king.jpg',
  },
  {
    id: 'king-7',
    name: 'Cedric Diggory',
    candidateNumber: 7,
    major: 'CEIT',
    year: '1st year',
    gender: 'Male',
    image: '/images/7_king.jpg',
  },

  // --- QUEEN CANDIDATES (Female 1..7) ---
  {
    id: 'queen-1',
    name: 'Hermonie Granger',
    candidateNumber: 1,
    major: 'CEIT',
    year: '1st year',
    gender: 'Female',
    image: '/images/1_queen.jpg',
  },
  {
    id: 'queen-2',
    name: 'Ginny Weasley',
    candidateNumber: 2,
    major: 'CEIT',
    year: '1st year',
    gender: 'Female',
    image: '/images/2_queen.jpg',
  },
  {
    id: 'queen-3',
    name: 'Luna Lovegood',
    candidateNumber: 3,
    major: 'CEIT',
    year: '1st year',
    gender: 'Female',
    image: '/images/3_queen.jpg',
  },
  {
    id: 'queen-4',
    name: 'Cho Chang',
    candidateNumber: 4,
    major: 'CEIT',
    year: '1st year',
    gender: 'Female',
    image: '/images/4_queen.jpg',
  },
  {
    id: 'queen-5',
    name: 'Fleur Delacor',
    candidateNumber: 5,
    major: 'CEIT',
    year: '1st year',
    gender: 'Female',
    image: '/images/5_queen.jpg',
  },
  {
    id: 'queen-6',
    name: 'Khin Yadanar Oo',
    candidateNumber: 6,
    major: 'CEIT',
    year: '1st year',
    gender: 'Female',
    image: '/images/6_queen.jpg',
  },
  {
    id: 'queen-7',
    name: 'May Myat Thu',
    candidateNumber: 7,
    major: 'CEIT',
    year: '1st year',
    gender: 'Female',
    image: '/images/7_queen.jpg',
  },
];
