export const MENS_SIZES = ['US 6', 'US 7', 'US 8', 'US 9', 'US 10', 'US 11', 'US 12'];
export const LADIES_SIZES = ['US 4', 'US 5', 'US 6', 'US 7', 'US 8', 'US 9', 'US 10'];
export const KIDS_SIZES = ['US 10K', 'US 11K', 'US 12K', 'US 13K', 'US 1', 'US 2', 'US 3', 'US 4', 'US 5'];

export const ALL_FILTER_SIZES = [
  'US 4', 'US 5', 'US 6', 'US 7', 'US 8', 'US 9', 'US 10', 'US 11', 'US 12',
  'US 10K', 'US 11K', 'US 12K', 'US 13K', 'US 1', 'US 2', 'US 3',
];

export const AUDIENCE_SIZES = {
  men: MENS_SIZES,
  women: LADIES_SIZES,
  kids: KIDS_SIZES,
  all: ALL_FILTER_SIZES,
};

export const AUDIENCE_OPTIONS = [
  { value: 'all', label: 'All Departments' },
  { value: 'men', label: "Men's (6-12)" },
  { value: 'women', label: "Ladies' (4-10)" },
  { value: 'kids', label: 'Kids (10K-5)' },
];

export const AUDIENCE_LABELS = {
  men: "Men's",
  women: "Ladies'",
  kids: 'Kids',
  all: 'All',
};
