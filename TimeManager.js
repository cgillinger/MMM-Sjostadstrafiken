class TimeManager {
    static parseTimeToMinutes(timeStr) {
        try {
            const [hours, minutes] = timeStr.split(':').map(Number);
            if (isNaN(hours) || isNaN(minutes)) {
                throw new Error(`Invalid time format: ${timeStr}`);
            }
            return hours * 60 + minutes;
        } catch (error) {
            console.error("[TimeManager] Time parsing error:", error);
            return 0;
        }
    }

    static formatMinutesToTime(minutes) {
        try {
            const hours = Math.floor(minutes / 60);
            const mins = minutes % 60;
            return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
        } catch (error) {
            console.error("[TimeManager] Time formatting error:", error);
            return "00:00";
        }
    }

    static getCurrentTime() {
        const now = new Date();
        return {
            hours: now.getHours(),
            minutes: now.getMinutes(),
            totalMinutes: now.getHours() * 60 + now.getMinutes(),
            timestamp: now.getTime()
        };
    }

    static isWeekend(date) {
        try {
            const day = date.getDay();
            return day === 0 || day === 6;
        } catch (error) {
            console.error("[TimeManager] Weekend check error:", error);
            return false;
        }
    }

    static getScheduleType(date, holidayCalendar) {
        try {
            if (!date || !(date instanceof Date)) {
                throw new Error('Invalid date provided');
            }
            return holidayCalendar.getScheduleType(date);
        } catch (error) {
            console.error("[TimeManager] Schedule type error:", error);
            return 'weekday';
        }
    }

    static timeInRange(currentMinutes, startTime, endTime) {
        try {
            const start = this.parseTimeToMinutes(startTime);
            const end = this.parseTimeToMinutes(endTime);
            
            if (end < start) {
                return currentMinutes >= start || currentMinutes <= end;
            }
            return currentMinutes >= start && currentMinutes <= end;
        } catch (error) {
            console.error("[TimeManager] Time range check error:", error);
            return false;
        }
    }

    static getNextOccurrence(time, referenceDate = new Date()) {
        try {
            const [hours, minutes] = time.split(':').map(Number);
            const nextDate = new Date(referenceDate);
            nextDate.setHours(hours, minutes, 0, 0);
            
            if (nextDate <= referenceDate) {
                nextDate.setDate(nextDate.getDate() + 1);
            }
            
            return nextDate;
        } catch (error) {
            console.error("[TimeManager] Next occurrence calculation error:", error);
            return new Date();
        }
    }

    static diffMinutes(time1, time2) {
        try {
            const minutes1 = this.parseTimeToMinutes(time1);
            const minutes2 = this.parseTimeToMinutes(time2);
            return Math.abs(minutes1 - minutes2);
        } catch (error) {
            console.error("[TimeManager] Time difference calculation error:", error);
            return 0;
        }
    }
}

if (typeof module !== 'undefined') {
    module.exports = TimeManager;
}

// Ensure TimeManager is globally available
if (typeof window !== 'undefined') {
    window.TimeManager = TimeManager;
}