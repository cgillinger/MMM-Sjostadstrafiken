const NodeHelper = require("node_helper");
const HolidayCalendar = require("./holidays.js");
const TimeManager = require("./TimeManager.js");
const fs = require('fs').promises;
const path = require('path');

module.exports = NodeHelper.create({
   start: function() {
       console.log("[MMM-Sjostadstrafiken] Helper started");
       this.schedules = null;
       this.holidayCalendar = new HolidayCalendar();
       this.config = null;
       this.scheduleCache = {
           currentType: null,
           nextDayType: null,
           lastCheck: null
       };
       this.initializationCount = 0;
   },

   async loadSchedules() {
       try {
           console.log("[MMM-Sjostadstrafiken] Loading schedules, attempt:", this.initializationCount + 1);
           const schedulePath = path.join(__dirname, 'schedules', 'ressel-sjo.json');
           
           try {
               const dirContents = await fs.readdir(path.join(__dirname, 'schedules'));
               console.log("[MMM-Sjostadstrafiken] Schedule directory contents:", dirContents);
           } catch (dirError) {
               console.error("[MMM-Sjostadstrafiken] Error reading schedule directory:", dirError);
           }
           
           console.log("[MMM-Sjostadstrafiken] Attempting to read:", schedulePath);
           const data = await fs.readFile(schedulePath, 'utf8');
           console.log("[MMM-Sjostadstrafiken] Schedule file read successfully");
           
           const rawSchedules = JSON.parse(data);
           console.log("[MMM-Sjostadstrafiken] Schedule structure:", 
               Object.keys(rawSchedules.schedules || {}));
           
           this.validateSchedules(rawSchedules);
           this.schedules = rawSchedules;
           
           this.sendSocketNotification("SCHEDULES_LOADED", this.schedules);
           console.log("[MMM-Sjostadstrafiken] Schedules validated and sent");
           
           return true;
       } catch (error) {
           console.error("[MMM-Sjostadstrafiken] Error loading schedules:", error);
           console.error("[MMM-Sjostadstrafiken] Stack trace:", error.stack);
           this.handleError(error);
           return false;
       }
   },

   validateSchedules(schedules) {
       if (!schedules || typeof schedules !== 'object') {
           throw new Error('Invalid schedule data format');
       }

       if (!schedules.schedules || 
           !schedules.schedules.weekday || 
           !schedules.schedules.weekend) {
           throw new Error('Missing required schedule types');
       }

       ['weekday', 'weekend'].forEach(type => {
           const schedule = schedules.schedules[type];
           if (!schedule.departures || 
               !Object.keys(schedule.departures).length) {
               throw new Error(`Invalid ${type} schedule structure`);
           }
       });

       console.log("[MMM-Sjostadstrafiken] Schedule validation passed");
   },

   handleError(error) {
       console.error("[MMM-Sjostadstrafiken] Error:", error);
       this.sendSocketNotification("ERROR", {
           message: error.message || 'Unknown error occurred',
           type: 'ERROR',
           details: error.stack
       });
   },

   updateScheduleTypes(date) {
       const now = date.getTime();
       if (!this.scheduleCache.lastCheck || now - this.scheduleCache.lastCheck > 300000) {
           this.scheduleCache = {
               currentType: TimeManager.getScheduleType(date, this.holidayCalendar),
               nextDayType: TimeManager.getScheduleType(
                   new Date(date.getTime() + 86400000),
                   this.holidayCalendar
               ),
               lastCheck: now
           };
       }
       return this.scheduleCache;
   },

   processSchedule(schedule, currentTime, isTomorrow = false) {
       if (!schedule?.departures) {
           console.warn("[MMM-Sjostadstrafiken] Invalid schedule structure");
           return {};
       }
       
       const processed = Object.entries(schedule.departures).reduce((acc, [stop, times]) => {
           if (!Array.isArray(times)) {
               console.warn(`[MMM-Sjostadstrafiken] Invalid times for stop: ${stop}`);
               return acc;
           }

           const departures = times
               .map(time => ({
                   time,
                   minutes: TimeManager.parseTimeToMinutes(time),
                   tomorrow: isTomorrow
               }))
               .filter(dep => isTomorrow || dep.minutes > currentTime.totalMinutes)
               .sort((a, b) => {
                   if (a.tomorrow !== b.tomorrow) return a.tomorrow ? 1 : -1;
                   return a.minutes - b.minutes;
               });
               
           if (departures.length) acc[stop] = departures;
           return acc;
       }, {});
           
       return processed;
   },

   getDepartures(date) {
       try {
           console.log("[MMM-Sjostadstrafiken] Getting departures for date:", date);
           if (!this.schedules?.schedules) {
               console.log("[MMM-Sjostadstrafiken] No schedules available");
               throw new Error('No valid schedules loaded');
           }

           const scheduleTypes = this.updateScheduleTypes(date);
           console.log("[MMM-Sjostadstrafiken] Schedule types:", scheduleTypes);
           
           const currentTime = TimeManager.getCurrentTime();
           console.log("[MMM-Sjostadstrafiken] Current time:", currentTime);
           
           const currentSchedule = this.schedules.schedules[scheduleTypes.currentType];
           const currentDepartures = this.processSchedule(currentSchedule, currentTime);
           console.log("[MMM-Sjostadstrafiken] Current departures processed");

           const nextDaySchedule = this.schedules.schedules[scheduleTypes.nextDayType];
           const nextDayDepartures = this.processSchedule(nextDaySchedule, currentTime, true);
           console.log("[MMM-Sjostadstrafiken] Next day departures processed");

           const mergedDepartures = this.mergeDepartures(currentDepartures, nextDayDepartures);
           console.log("[MMM-Sjostadstrafiken] Departures merged, sending update");

           this.sendSocketNotification("DEPARTURES_UPDATED", mergedDepartures);
           
       } catch (error) {
           console.error("[MMM-Sjostadstrafiken] Error getting departures:", error);
           this.handleError(error);
       }
   },

   mergeDepartures(current, next) {
       const merged = { ...current };
       
       Object.entries(next).forEach(([stop, departures]) => {
           if (!merged[stop]) {
               merged[stop] = departures;
           } else {
               merged[stop] = [...merged[stop], ...departures]
                   .sort((a, b) => {
                       if (a.tomorrow !== b.tomorrow) return a.tomorrow ? 1 : -1;
                       return a.minutes - b.minutes;
                   });
           }
       });

       return merged;
   },

   socketNotificationReceived: function(notification, payload) {
       console.log("[MMM-Sjostadstrafiken] Socket notification received:", notification);
       
       switch(notification) {
           case "INIT":
               console.log("[MMM-Sjostadstrafiken] Initializing with config:", payload);
               this.config = payload;
               this.loadSchedules();
               break;
           case "GET_DEPARTURES":
               if (this.schedules) {
                   this.getDepartures(new Date(payload.date));
               } else {
                   console.warn("[MMM-Sjostadstrafiken] Attempted to get departures without schedules");
                   this.loadSchedules();
               }
               break;
           default:
               console.log(`[MMM-Sjostadstrafiken] Unknown notification: ${notification}`);
       }
   }
});
