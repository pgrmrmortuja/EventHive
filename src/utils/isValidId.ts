const MAX_INT_ID = 2147483647;

export const isValidId = (value: string): boolean => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 && number <= MAX_INT_ID;
};