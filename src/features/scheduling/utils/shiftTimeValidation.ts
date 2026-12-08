export function shiftTimeRangeInvalid(startTime: string, endTime: string) {
  if (!startTime?.trim() || !endTime?.trim()) return false;
  const parseMinutes = (value: string) => {
    const [hour, minute] = value.split(":");
    return (Number(hour) || 0) * 60 + (Number(minute) || 0);
  };
  return parseMinutes(endTime) <= parseMinutes(startTime);
}