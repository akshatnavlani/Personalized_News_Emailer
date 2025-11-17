/**
 * Availability Service
 * Tracks and calculates system availability metrics
 * Target: 99.5% uptime as per SM-18 requirements
 */

const monitoringService = require('./monitoringService');

/**
 * Calculate availability percentage for a given period
 * @param {number} totalTime - Total time in milliseconds
 * @param {number} downtime - Downtime in milliseconds
 * @returns {number} Availability percentage (0-100)
 */
function calculateAvailability(totalTime, downtime) {
  if (totalTime === 0) return 100;
  const uptime = totalTime - downtime;
  return (uptime / totalTime) * 100;
}

/**
 * Get current availability percentage
 * @returns {Object} Current availability data
 */
function getCurrentAvailability() {
  const metrics = monitoringService.getMetrics();
  const uptime = monitoringService.getUptime();
  const downtime = metrics.downtime.totalDowntime;
  
  const availabilityPercentage = calculateAvailability(uptime, downtime);
  const meetsTarget = availabilityPercentage >= 99.5;
  
  return {
    percentage: parseFloat(availabilityPercentage.toFixed(4)),
    uptime,
    downtime,
    meetsTarget,
    targetPercentage: 99.5,
    formattedUptime: monitoringService.formatUptime(uptime),
    formattedDowntime: monitoringService.formatUptime(downtime)
  };
}

/**
 * Calculate availability for a specific time range
 * @param {Date} startDate - Start date
 * @param {Date} endDate - End date
 * @returns {Object} Availability data for the period
 */
function getAvailabilityForPeriod(startDate, endDate) {
  const metrics = monitoringService.getMetrics();
  const totalTime = endDate.getTime() - startDate.getTime();
  
  // Filter downtime incidents within the period
  const periodDowntime = metrics.downtime.recentIncidents
    .filter(incident => {
      const incidentStart = new Date(incident.startTime).getTime();
      const incidentEnd = incident.endTime 
        ? new Date(incident.endTime).getTime() 
        : Date.now();
      
      // Check if incident overlaps with the period
      return incidentStart < endDate.getTime() && incidentEnd > startDate.getTime();
    })
    .reduce((total, incident) => {
      // Calculate overlap duration
      const incidentStart = Math.max(
        new Date(incident.startTime).getTime(),
        startDate.getTime()
      );
      const incidentEnd = Math.min(
        incident.endTime ? new Date(incident.endTime).getTime() : Date.now(),
        endDate.getTime()
      );
      
      return total + (incidentEnd - incidentStart);
    }, 0);
  
  const availability = calculateAvailability(totalTime, periodDowntime);
  
  return {
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    percentage: parseFloat(availability.toFixed(4)),
    uptime: totalTime - periodDowntime,
    downtime: periodDowntime,
    meetsTarget: availability >= 99.5,
    targetPercentage: 99.5,
    incidentCount: metrics.downtime.recentIncidents.filter(incident => {
      const incidentStart = new Date(incident.startTime).getTime();
      return incidentStart >= startDate.getTime() && incidentStart <= endDate.getTime();
    }).length
  };
}

/**
 * Get monthly availability report
 * @param {number} year - Year
 * @param {number} month - Month (1-12)
 * @returns {Object} Monthly availability report
 */
function getMonthlyAvailability(year, month) {
  // Validate inputs
  if (!year || !month || month < 1 || month > 12) {
    throw new Error('Invalid year or month');
  }
  
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59, 999);
  
  return {
    month,
    year,
    ...getAvailabilityForPeriod(startDate, endDate)
  };
}

/**
 * Get daily availability for the last N days
 * @param {number} days - Number of days to retrieve (default: 7)
 * @returns {Array} Array of daily availability data
 */
function getDailyAvailability(days = 7) {
  if (days < 1 || days > 90) {
    throw new Error('Days must be between 1 and 90');
  }
  
  const dailyData = [];
  const now = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const dayStart = new Date(now);
    dayStart.setDate(now.getDate() - i);
    dayStart.setHours(0, 0, 0, 0);
    
    const dayEnd = new Date(dayStart);
    dayEnd.setHours(23, 59, 59, 999);
    
    const dayAvailability = getAvailabilityForPeriod(dayStart, dayEnd);
    dailyData.push({
      date: dayStart.toISOString().split('T')[0],
      ...dayAvailability
    });
  }
  
  return dailyData;
}

/**
 * Get availability summary with trends
 * @returns {Object} Comprehensive availability summary
 */
function getAvailabilitySummary() {
  const current = getCurrentAvailability();
  const last7Days = getDailyAvailability(7);
  const last30Days = getDailyAvailability(30);
  
  // Calculate average availability
  const avg7Days = last7Days.reduce((sum, day) => sum + day.percentage, 0) / last7Days.length;
  const avg30Days = last30Days.reduce((sum, day) => sum + day.percentage, 0) / last30Days.length;
  
  // Find lowest availability day
  const lowestDay7 = last7Days.reduce((min, day) => 
    day.percentage < min.percentage ? day : min
  );
  const lowestDay30 = last30Days.reduce((min, day) => 
    day.percentage < min.percentage ? day : min
  );
  
  return {
    current,
    trends: {
      last7Days: {
        average: parseFloat(avg7Days.toFixed(4)),
        lowest: {
          date: lowestDay7.date,
          percentage: lowestDay7.percentage
        },
        meetsTarget: avg7Days >= 99.5
      },
      last30Days: {
        average: parseFloat(avg30Days.toFixed(4)),
        lowest: {
          date: lowestDay30.date,
          percentage: lowestDay30.percentage
        },
        meetsTarget: avg30Days >= 99.5
      }
    },
    targetPercentage: 99.5
  };
}

/**
 * Get downtime incidents report
 * @param {Object} options - Filter options
 * @returns {Object} Downtime incidents report
 */
function getDowntimeReport(options = {}) {
  const { limit = 10, startDate, endDate } = options;
  const metrics = monitoringService.getMetrics();
  
  let incidents = [...metrics.downtime.recentIncidents];
  
  // Filter by date range if provided
  if (startDate || endDate) {
    incidents = incidents.filter(incident => {
      const incidentTime = new Date(incident.startTime).getTime();
      if (startDate && incidentTime < new Date(startDate).getTime()) return false;
      if (endDate && incidentTime > new Date(endDate).getTime()) return false;
      return true;
    });
  }
  
  // Sort by start time (most recent first)
  incidents.sort((a, b) => 
    new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
  );
  
  // Apply limit
  const limitedIncidents = incidents.slice(0, limit);
  
  // Calculate statistics
  const totalIncidents = incidents.length;
  const totalDowntime = incidents.reduce((sum, inc) => sum + (inc.duration || 0), 0);
  const avgDuration = totalIncidents > 0 ? totalDowntime / totalIncidents : 0;
  const longestIncident = incidents.reduce((max, inc) => 
    (inc.duration || 0) > (max.duration || 0) ? inc : max
  , { duration: 0 });
  
  return {
    incidents: limitedIncidents,
    statistics: {
      totalIncidents,
      totalDowntime,
      averageDuration: Math.round(avgDuration),
      longestIncident: {
        duration: longestIncident.duration || 0,
        reason: longestIncident.reason,
        startTime: longestIncident.startTime
      },
      formattedTotalDowntime: monitoringService.formatUptime(totalDowntime),
      formattedAvgDuration: monitoringService.formatUptime(Math.round(avgDuration))
    }
  };
}

/**
 * Check if current availability meets SLA target
 * @returns {Object} SLA compliance status
 */
function checkSLACompliance() {
  const current = getCurrentAvailability();
  const last30Days = getDailyAvailability(30);
  const avg30Days = last30Days.reduce((sum, day) => sum + day.percentage, 0) / last30Days.length;
  
  const currentMeets = current.meetsTarget;
  const monthlyMeets = avg30Days >= 99.5;
  
  return {
    isCompliant: currentMeets && monthlyMeets,
    current: {
      percentage: current.percentage,
      meetsTarget: currentMeets
    },
    monthly: {
      percentage: parseFloat(avg30Days.toFixed(4)),
      meetsTarget: monthlyMeets
    },
    targetPercentage: 99.5,
    status: (currentMeets && monthlyMeets) ? 'compliant' : 'non-compliant',
    message: (currentMeets && monthlyMeets) 
      ? 'System meets 99.5% availability SLA'
      : 'System availability below 99.5% SLA target'
  };
}

module.exports = {
  calculateAvailability,
  getCurrentAvailability,
  getAvailabilityForPeriod,
  getMonthlyAvailability,
  getDailyAvailability,
  getAvailabilitySummary,
  getDowntimeReport,
  checkSLACompliance
};
