export interface CodeCandidate {
  id: string;
  name: string;
  candidateNumber: number;
  major: string;
  year: string;
  gender: 'Male' | 'Female';
  /**
   * Place King & Queen images inside /public/images/
   * Kings: 1_king.jpg, 2_king.jpg, 3_king.jpg, 4_king.jpg
   * Queens: 1_queen.jpg, 2_queen.jpg, 3_queen.jpg, 4_queen.jpg
   */
  image: string;
}

export const CODE_CANDIDATES: CodeCandidate[] = [
  // --- KING CANDIDATES (Male) ---
  {
    id: 'king-1',
    name: 'Kyaw Zin Htet',
    candidateNumber: 1,
    major: 'CEIT',
    year: '1st year',
    gender: 'Male',
    image: '/images/1_king.jpg',
  },
  {
    id: 'king-2',
    name: 'Min Khant Ko',
    candidateNumber: 2,
    major: 'CEIT',
    year: '1st year',
    gender: 'Male',
    image: '/images/2_king.jpg',
  },
  {
    id: 'king-3',
    name: 'Htet Naing Lin',
    candidateNumber: 3,
    major: 'CEIT',
    year: '1st year',
    gender: 'Male',
    image: '/images/3_king.jpg',
  },
  {
    id: 'king-4',
    name: 'Kaung Myat Thu',
    candidateNumber: 4,
    major: 'CEIT',
    year: '1st year',
    gender: 'Male',
    image: '/images/4_king.jpg',
  },

  // --- QUEEN CANDIDATES (Female) ---
  {
    id: 'queen-1',
    name: 'Su Myat Noe',
    candidateNumber: 1,
    major: 'CEIT',
    year: '1st year',
    gender: 'Female',
    image: '/images/1_queen.jpg',
  },
  {
    id: 'queen-2',
    name: 'Hnin Wai Lwin',
    candidateNumber: 2,
    major: 'CEIT',
    year: '1st year',
    gender: 'Female',
    image: '/images/2_queen.jpg',
  },
  {
    id: 'queen-3',
    name: 'Yoon Thiri Kyaw',
    candidateNumber: 3,
    major: 'CEIT',
    year: '1st year',
    gender: 'Female',
    image: '/images/3_queen.jpg',
  },
  {
    id: 'queen-4',
    name: 'Ei Mon Zaw',
    candidateNumber: 4,
    major: 'CEIT',
    year: '1st year',
    gender: 'Female',
    image: '/images/4_queen.jpg',
  },
];
