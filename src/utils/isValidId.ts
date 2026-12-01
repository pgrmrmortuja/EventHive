const MAX_INT_ID = 2147483647;

// True for whole positive numbers only, such as "1" or "25". Rejects "abc", "0", "1.5", "-3".
export const isValidId = (value: string): boolean => {
  return /^[1-9]\d*$/.test(value) && Number(value) <= MAX_INT_ID;
};
