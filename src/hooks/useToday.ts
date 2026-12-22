import dayjs from "dayjs";
import {useEffect, useState} from "react";

// Start of today, refreshed at midnight so date-based queries roll over.
// Only call from components that render after hydration.
export const useToday = () => {
  const [today, setToday] = useState(() => dayjs().startOf("day"));

  useEffect(() => {
    const timer = window.setTimeout(
      () => setToday(dayjs().startOf("day")),
      today.add(1, "day").diff(dayjs()),
    );
    return () => window.clearTimeout(timer);
  }, [today]);

  return today;
};
