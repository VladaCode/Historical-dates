export type HistoricalEvent = {
  year: number;
  description: string;
};

export type HistoricalPeriod = {
  id: number;
  title: string;
  startYear: number;
  endYear: number;
  events: HistoricalEvent[];
};
