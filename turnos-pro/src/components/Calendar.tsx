import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isBefore, startOfDay, getDay } from 'date-fns';
import { es } from 'date-fns/locale';
import styles from './Calendar.module.css';

interface CalendarProps {
  selectedDate: Date | null;
  onSelectDate: (date: Date) => void;
  availableDays?: number[]; // 0 for Sunday, 1 for Monday, etc.
}

export default function Calendar({ selectedDate, onSelectDate, availableDays = [1, 2, 3, 4, 5, 6] }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = React.useState(startOfMonth(new Date()));

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth)
  });

  // Calculate empty cells for the start of the month
  const startDay = getDay(startOfMonth(currentMonth));
  const emptyDays = Array(startDay === 0 ? 6 : startDay - 1).fill(null); // Adjust for Monday start (if desired, currently default starts Sunday. Let's make it Sunday start for simplicity or Monday start? Usually in Latam it's Monday start. Let's stick to Sunday start for standard date-fns getDay)
  
  // Let's do Monday start:
  // getDay returns 0 for Sunday, 1 for Monday.
  const emptyCellsCount = startDay === 0 ? 6 : startDay - 1;
  const emptyCells = Array.from({ length: emptyCellsCount });

  return (
    <div className={styles.calendarContainer}>
      <div className={styles.header}>
        <button type="button" onClick={prevMonth} className={styles.navButton}>
          <ChevronLeft size={20} />
        </button>
        <h3 className={styles.monthName}>
          {format(currentMonth, 'MMMM yyyy', { locale: es })}
        </h3>
        <button type="button" onClick={nextMonth} className={styles.navButton}>
          <ChevronRight size={20} />
        </button>
      </div>

      <div className={styles.weekdays}>
        {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map(day => (
          <div key={day} className={styles.weekday}>{day}</div>
        ))}
      </div>

      <div className={styles.daysGrid}>
        {emptyCells.map((_, i) => (
          <div key={`empty-${i}`} className={styles.emptyDay} />
        ))}
        {daysInMonth.map(date => {
          const isPast = isBefore(startOfDay(date), startOfDay(new Date()));
          const isAvailable = availableDays.includes(getDay(date)) && !isPast;
          const isSelected = selectedDate && date.getTime() === selectedDate.getTime();

          return (
            <button
              key={date.toString()}
              type="button"
              disabled={!isAvailable}
              onClick={() => onSelectDate(date)}
              className={`
                ${styles.dayButton} 
                ${!isSameMonth(date, currentMonth) ? styles.otherMonth : ''}
                ${isAvailable ? styles.available : styles.unavailable}
                ${isSelected ? styles.selected : ''}
              `}
            >
              {format(date, 'd')}
            </button>
          );
        })}
      </div>
    </div>
  );
}
