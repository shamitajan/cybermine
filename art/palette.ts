/** The CYBERMINE palette. Ramps run dark to light. */
export const INK = '#1d1a33';
export const P = {
  ink: INK,
  white: '#fff8e7',
  crystal: ['#0f5c73', '#14909a', '#2fc9b7', '#8af0d0', '#e6fff2'],
  amber: ['#8f4a1c', '#cf7a24', '#f5a932', '#ffd35c', '#fff0a8'],
  breach: ['#4d1247', '#99205f', '#e23d74', '#ff7d92', '#ffc7c4'],
  grass: ['#2f7d4b', '#469a50', '#63b557', '#86cb62', '#b2df78'],
  deepwood: ['#1f5560', '#2b7068', '#3d8b72', '#5aa57b', '#86c08a'],
  jade: ['#1f6f63', '#2f9070', '#4bab78', '#74c585', '#a9dc9b'],
  cool: ['#3b7f73', '#56a083', '#77ba92', '#9bcfa1', '#c5e4b8'],
  gold: ['#a3602a', '#c9852f', '#e0a63e', '#efc256', '#f9dc86'],
  slate: ['#3a3a5c', '#50527a', '#6b6f96', '#8d93b2', '#b9c0d0'],
  sand: ['#b98650', '#d6a866', '#ecc983', '#f7dfa2', '#fdf0c8'],
  path: ['#a9774c', '#c99762', '#e2b87e', '#f0cf98', '#f9e3b8'],
  water: ['#1f5f9e', '#2b7fbd', '#3da2d2', '#66c6de', '#b4ecec'],
  wood: ['#4f2f2f', '#75452f', '#a0653a', '#c88a4d', '#e5b56f'],
  stone: ['#5b5d78', '#7d8198', '#a3a8b8', '#c9cdd2', '#ebece6'],
  red: ['#7a2338', '#ad3440', '#dd5447', '#f58563', '#ffb88d'],
  purple: ['#3b2766', '#583a93', '#7d56bd', '#a884dc', '#d6bdf5'],
  blue: ['#23386f', '#2f58a0', '#4482cc', '#72b1e8', '#b5def7'],
  brick: ['#5e2c32', '#864038', '#b05c44', '#cf8058', '#e8a977'],
  green: ['#1e4d44', '#2c6b52', '#43895c', '#6ba86c', '#9fca86'],
  pink: ['#8c3f77', '#c25f94', '#e98bac', '#f9b6c4', '#ffdfdf'],
  cream: ['#a88a6c', '#cdb18a', '#ecd9ae', '#f9edcb', '#fffbe8'],
  night: ['#15132b', '#231f45', '#363064', '#4e4785', '#7069a8'],
} as const;
export type Ramp = readonly [string, string, string, string, string];
