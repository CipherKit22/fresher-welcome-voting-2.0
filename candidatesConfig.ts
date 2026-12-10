export interface CodeCandidate {
  id: string;
  name: string;
  candidateNumber: number;
  major: string;
  year: string;
  gender: 'Male' | 'Female';
  /**
   * Edit King & Queen photos directly here.
   * Example: '/images/king-1.jpg' or 'https://your-host.com/king-1.jpg'
   * Leave empty ('') to show the soft pastel card without an external photo.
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
    image: '',
  },
  {
    id: 'king-2',
    name: 'Min Khant Ko',
    candidateNumber: 2,
    major: 'Civil',
    year: '1st year',
    gender: 'Male',
    image: '',
  },
  {
    id: 'king-3',
    name: 'Htet Naing Lin',
    candidateNumber: 3,
    major: 'EC',
    year: '1st year',
    gender: 'Male',
    image: '',
  },
  {
    id: 'king-4',
    name: 'Kaung Myat Thu',
    candidateNumber: 4,
    major: 'Mech',
    year: '1st year',
    gender: 'Male',
    image: '',
  },

  // --- QUEEN CANDIDATES (Female) ---
  {
    id: 'queen-1',
    name: 'Su Myat Noe',
    candidateNumber: 1,
    major: 'Archi',
    year: '1st year',
    gender: 'Female',
    image: '',
  },
  {
    id: 'queen-2',
    name: 'Hnin Wai Lwin',
    candidateNumber: 2,
    major: 'EC',
    year: '1st year',
    gender: 'Female',
    image: '',
  },
  {
    id: 'queen-3',
    name: 'Yoon Thiri Kyaw',
    candidateNumber: 3,
    major: 'CEIT',
    year: '1st year',
    gender: 'Female',
    image: '',
  },
  {
    id: 'queen-4',
    name: 'Ei Mon Zaw',
    candidateNumber: 4,
    major: 'EP',
    year: '1st year',
    gender: 'Female',
    image: '',
  },
];
