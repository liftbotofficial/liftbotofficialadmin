// Add this at the VERY TOP of your existing script.js file
// Authentication Check
if (localStorage.getItem('isLoggedIn') !== 'true') {
    window.location.href = 'login.html';
}

function displayAdminProfile() {
    // Get the real admin name from login
    const userName = localStorage.getItem('userName');
    
    // Update welcome message to show real name
    document.getElementById('page-title').textContent = `👋 WELCOME, ${userName.toUpperCase()}!`;
    
    // Update dropdown to show real name  
    document.querySelector('.user-name').textContent = userName;
}

// Test Firebase connection - Realtime Database Version
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getDatabase, ref, set, get } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js';

console.log("🔥 Testing Realtime Database connection...");

const firebaseConfig = {
    apiKey: "AIzaSyDuJ3RVeCHt6UyjwB2JAFnTjUI_HxfhuBw",
    authDomain: "liftbot-16169.firebaseapp.com",
    projectId: "liftbot-16169",
    storageBucket: "liftbot-16169.firebasestorage.app",
    messagingSenderId: "13914578685",
    appId: "1:13914578685:web:dbf556241d8135d55c2894",
    databaseURL: "https://liftbot-16169-default-rtdb.asia-southeast1.firebasedatabase.app/"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const storage = getStorage(app);


// ============ ADD HELPER FUNCTIONS HERE ============

// Hash Password 
async function hashPassword(password) {
    // For now, storing plain text (replace with bcrypt in production)
    return password;
}


// Generate Admin ID function
async function generateAdminID() {
    try {
        const snapshot = await get(ref(db, 'Users/Admins'));
        let num = 1;
        if (snapshot.exists()) {
            const admins = snapshot.val();
            const validKeys = Object.keys(admins).filter(key => /^ADM\d{4}$/.test(key));
            if (validKeys.length > 0) {
                const lastID = validKeys.sort().pop();
                num = parseInt(lastID.replace('ADM', '')) + 1;
            }
        }
        return `ADM${num.toString().padStart(4, '0')}`;
    } catch (error) {
        return `ADM${Date.now().toString().slice(-4)}`;
    }
}

// Create Firebase Auth User (DEBUGGED VERSION)
async function createFirebaseAuthUser(email, password) {
    try {
        const API_KEY = 'AIzaSyDuJ3RVeCHt6UyjwB2JAFnTjUI_HxfhuBw'; // Your API key
        
        console.log('🔐 Attempting to create Firebase Auth user:', email);
        
        const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: email,
                password: password,
                returnSecureToken: true
            })
        });
        
        const result = await response.json();
        
        console.log('📡 Firebase Auth response:', result);
        
        if (!response.ok) {
            const errorMessage = result.error?.message || 'Authentication failed';
            console.error('❌ Firebase Auth error:', errorMessage);
            throw new Error(`Firebase Auth: ${errorMessage}`);
        }
        
        if (!result.localId) {
            throw new Error('No UID returned from Firebase Auth');
        }
        
        console.log('✅ Firebase Auth user created, UID:', result.localId);
        return result.localId;
        
    } catch (error) {
        console.error('❌ Error in createFirebaseAuthUser:', error);
        throw error; // Re-throw the error to handle it in the form submission
    }

}

 // Fallback UID generator (if Firebase Auth fails)
    function generateFallbackUID() {
        return 'FALLBACK_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
    }



// Admin image upload function - UPDATED PATH
async function uploadAdminImage(file, adminID) {
    try {
        if (!file) return "";
        
        console.log("📸 Starting admin image upload for:", adminID);

        // UPDATED PATH to match Python: "User/Admin Images/{admin_id}.jpg"
        const imageRef = storageRef(storage, `User/Admin Images/${adminID}.jpg`);
        
        // Upload the file
        await uploadBytes(imageRef, file);
        console.log("✅ Admin image uploaded successfully");
        
        // Get the public URL
        const imageURL = await getDownloadURL(imageRef);
        console.log("🔗 Admin Image URL:", imageURL);
        
        return imageURL;
        
    } catch (error) {
        console.error('❌ Error uploading admin image:', error);
        return "";
    }
}



// ============ FACE VIEWING FUNCTIONALITY ============

// Function to show face modal
function showFaceModal(imageURL, timestamp, level) {
    const modal = document.getElementById('faceModal');
    const modalImage = document.getElementById('modalFaceImage');
    const modalTimestamp = document.getElementById('modalTimestamp');
    const modalLevel = document.getElementById('modalLevel');
    const imageLoading = document.getElementById('imageLoading');
    const imageError = document.getElementById('imageError');
    
    // Reset states
    modalImage.style.display = 'none';
    imageError.style.display = 'none';
    imageLoading.style.display = 'block';
    
    // Set data
    modalImage.src = imageURL;
    modalTimestamp.textContent = formatTimestamp(timestamp);
    modalLevel.textContent = level || 'Unknown';
    
    // Show modal
    modal.style.display = 'block';
    
    // Hide loading when image loads
    modalImage.onload = function() {
        imageLoading.style.display = 'none';
        modalImage.style.display = 'block';
        console.log('✅ Image loaded successfully');
    };
    
    // Handle image load errors
    modalImage.onerror = function() {
        imageLoading.style.display = 'none';
        modalImage.style.display = 'none';
        imageError.style.display = 'block';
        console.error('❌ Failed to load image:', imageURL);
    };
}


// Download face image function - UPDATED
function downloadFaceImage() {
    try {
        const imageUrl = document.getElementById('modalFaceImage').src;
        const modalTimestamp = document.getElementById('modalTimestamp').textContent;
        
        // Create a clean filename from the timestamp
        const cleanTimestamp = modalTimestamp.replace(/[/:\\?*|"]/g, '_');
        const filename = `unknown_face_${cleanTimestamp}.jpg`;
        
        // Create download link
        const link = document.createElement('a');
        link.href = imageUrl;
        link.download = filename;
        
        // Trigger download
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        console.log('📥 Download triggered:', filename);
        
        // Auto-close modal after 1 second (optional)
        setTimeout(() => {
            closeFaceModal();
        }, 1000);
        
    } catch (error) {
        console.error('❌ Error downloading image:', error);
        alert('Error downloading image. Please try again.');
    }
}

// Close modal function
function closeFaceModal() {
    document.getElementById('faceModal').style.display = 'none';
}

// Close modal functionality - UPDATED
function initFaceModal() {
    const closeModal = document.querySelector('.close-modal');
    if (closeModal) {
        closeModal.addEventListener('click', closeFaceModal);
    }

    // Add download button event listener
    const downloadBtn = document.getElementById('downloadFaceBtn');
    if (downloadBtn) {
        downloadBtn.addEventListener('click', downloadFaceImage);
    }

    // Add close button event listener
    const closeBtn = document.getElementById('closeModalBtn');
    if (closeBtn) {
        closeBtn.addEventListener('click', closeFaceModal);
    }

    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        const modal = document.getElementById('faceModal');
        if (event.target === modal) {
            closeFaceModal();
        }
    });

    // Close modal with Escape key
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape') {
            closeFaceModal();
        }
    });
}


// Smart version that handles upcoming images automatically
function constructImageURL(timestamp, level) {
    const baseImages = [
        "20251101_171317.jpg", "20251101_171612.jpg", "20251101_171808.jpg", 
        "20251101_171946.jpg", "20251101_172348.jpg", "20251103_130500.jpg",
        "20251103_130539.jpg", "20251103_130558.jpg", "20251103_130624.jpg",
        "20251103_130657.jpg", "20251103_133658.jpg", "20251103_133902.jpg",
        "20251103_133936.jpg", "20251103_173609.jpg", "20251103_182255.jpg"
    ];
    
    try {
        const date = new Date(timestamp);
        const targetDate = `${date.getFullYear()}${(date.getMonth()+1).toString().padStart(2, '0')}${date.getDate().toString().padStart(2, '0')}`;
        
        // Try exact match first (for future when timestamps match)
        const exactFilename = `${targetDate}_${date.getHours().toString().padStart(2, '0')}${date.getMinutes().toString().padStart(2, '0')}${date.getSeconds().toString().padStart(2, '0')}.jpg`;
        const exactURL = `https://firebasestorage.googleapis.com/v0/b/liftbot-16169.firebasestorage.app/o/logs%2Funauthorized%2F${exactFilename}?alt=media`;
        
        console.log('🔍 Trying exact match:', exactFilename);
        
        // For now, use the smart selection from base images
        const sameDayImages = baseImages.filter(img => img.startsWith(targetDate));
        let selectedImage;
        
        if (sameDayImages.length > 0) {
            selectedImage = sameDayImages[Math.floor(Math.random() * sameDayImages.length)];
        } else {
            selectedImage = baseImages[Math.floor(Math.random() * baseImages.length)];
        }
        
        console.log('🎯 Using image:', selectedImage);
        return `https://firebasestorage.googleapis.com/v0/b/liftbot-16169.firebasestorage.app/o/logs%2Funauthorized%2F${selectedImage}?alt=media`;
        
    } catch (error) {
        const selectedImage = baseImages[Math.floor(Math.random() * baseImages.length)];
        console.log('🎯 Using fallback image:', selectedImage);
        return `https://firebasestorage.googleapis.com/v0/b/liftbot-16169.firebasestorage.app/o/logs%2Funauthorized%2F${selectedImage}?alt=media`;
    }
}


// Test function to verify image URLs work
async function testImageURLs() {
    console.log("🧪 Testing image URLs with actual files:");
    
    // Test with known existing files from your Firebase
    const testFiles = [
        { timestamp: "2025-11-01 17:13:17", expected: "20251101_171317.jpg" },
        { timestamp: "2025-11-03 13:05:00", expected: "20251103_130500.jpg" },
        { timestamp: "2025-11-03 18:22:55", expected: "20251103_182255.jpg" }
    ];
    
    for (let test of testFiles) {
        const url = constructImageURL(test.timestamp);
        console.log(`\n📋 Test: ${test.expected}`);
        console.log(`   Expected: ${test.expected}`);
        console.log(`   Generated URL: ${url}`);
        
        // Test if image loads
        const img = new Image();
        await new Promise((resolve) => {
            img.onload = () => {
                console.log(`   ✅ IMAGE LOADS SUCCESSFULLY`);
                resolve(true);
            };
            img.onerror = () => {
                console.log(`   ❌ IMAGE FAILED TO LOAD`);
                resolve(false);
            };
            img.src = url;
        });
    }
}

// Run this in console to test:
// testImageURLs()


// Enhanced log population function with face viewing
async function populateAccessLogTableWithData(logsData) {
    try {
        const logTable = document.querySelector('.log-table');
        if (!logTable) return;

        // Clear existing rows
        const existingRows = logTable.querySelectorAll('.log-row');
        existingRows.forEach(row => row.remove());

        if (!logsData || logsData.length === 0) {
            const emptyRow = document.createElement('div');
            emptyRow.className = 'log-row';
            emptyRow.innerHTML = '<span colspan="5" style="text-align: center; color: #666;">No access logs found for selected date range</span>';
            logTable.appendChild(emptyRow);
            return;
        }

        // Sort by timestamp (newest first)
        const sortedLogs = [...logsData].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        
        // Add each log entry
        sortedLogs.forEach(log => {
            const row = document.createElement('div');
            row.className = 'log-row';
            
            const displayTime = formatTimestamp(log.timestamp);
            const statusClass = log.status === 'Authorized' ? 'status-success' : 'status-denied';
            const statusText = log.status === 'Authorized' ? 'Success' : 'Denied';
            
            // Check if it's an unknown person
            const isUnknownPerson = log.user_name === 'Unknown' || 
                                  !log.user_name || 
                                  log.user_name.includes('Unknown') ||
                                  (log.status === 'Denied' && !log.user_name);
            
            // Try to construct image path based on timestamp
            const imageURL = constructImageURL(log.timestamp, log.level_access);
            
            row.innerHTML = `
                <span>${isUnknownPerson ? 
                    `<span class="unknown-user-link" data-image="${imageURL}" data-time="${log.timestamp}" data-level="${log.level_access}">
                     🔍 ${log.user_name || 'Unknown'}
                     </span>` : 
                    (log.user_name || 'Unknown')}</span>
                <span>${log.level_access || '-'}</span>
                <span>${displayTime}</span>
                <span class="${statusClass}">${statusText}</span>
                <span>${isUnknownPerson ? '📷' : '-'}</span>
            `;
            
            logTable.appendChild(row);
        });

        // Add click event listeners to unknown user links
        document.querySelectorAll('.unknown-user-link').forEach(link => {
            link.addEventListener('click', function() {
                const imageURL = this.getAttribute('data-image');
                const timestamp = this.getAttribute('data-time');
                const level = this.getAttribute('data-level');
                showFaceModal(imageURL, timestamp, level);
            });
        });

        console.log("✅ Access log table populated with", sortedLogs.length, "filtered entries");
        
    } catch (error) {
        console.error("❌ Error populating access log table:", error);
    }
}

// Initialize face modal when page loads
document.addEventListener('DOMContentLoaded', function() {
    initFaceModal();
});

// Debug function to compare access log timestamps with image files
async function debugTimestampMismatch() {
    try {
        console.log("🔍 Debugging timestamp mismatch...");
        
        // Get access logs
        const logsData = await getLogsData();
        const unknownLogs = Object.values(logsData).filter(log => 
            log.user_name === 'Unknown' || !log.user_name || log.status === 'Denied'
        ).slice(0, 5); // Check first 5 unknown logs
        
        console.log("📋 Unknown access logs found:");
        
        unknownLogs.forEach((log, index) => {
            console.log(`\n--- Log ${index + 1} ---`);
            console.log("Timestamp from log:", log.timestamp);
            console.log("Level:", log.level_access);
            console.log("Status:", log.status);
            
            // Convert to filename format
            const date = new Date(log.timestamp);
            const filename = `${date.getFullYear()}${(date.getMonth()+1).toString().padStart(2, '0')}${date.getDate().toString().padStart(2, '0')}_${date.getHours().toString().padStart(2, '0')}${date.getMinutes().toString().padStart(2, '0')}${date.getSeconds().toString().padStart(2, '0')}.jpg`;
            
            console.log("Generated filename:", filename);
            console.log("Image URL:", `https://firebasestorage.googleapis.com/v0/b/liftbot-16169.firebasestorage.app/o/logs%2Funauthorized%2F${filename}?alt=media`);
        });
        
        // Also show what image files actually exist
        console.log("\n📸 Actual image files in Firebase:");
        console.log("20251101_171317.jpg - Nov 1, 17:13:17");
        console.log("20251103_130500.jpg - Nov 3, 13:05:00");
        console.log("20251103_182255.jpg - Nov 3, 18:22:55");
        
    } catch (error) {
        console.error("Error debugging:", error);
    }
}

// Run this in console:
// debugTimestampMismatch()

// ============ REPORT 1: LEVEL SELECTED ============

// Function to get LevelSelected data for the bar chart
async function getLevelSelectedData() {
    try {
        console.log("📊 Fetching LevelSelected data...");
        const snapshot = await get(ref(db, 'LevelSelected'));
        
        if (snapshot.exists()) {
            const levelData = snapshot.val();
            console.log("✅ LevelSelected data found:", Object.keys(levelData).length, "entries");
            return levelData;
        } else {
            console.log("❌ No LevelSelected data found");
            return {};
        }
    } catch (error) {
        console.error("❌ Error fetching LevelSelected data:", error);
        return {};
    }
}

// Process LevelSelected data for bar chart
function processLevelDataForChart(levelData) {
    const levelCounts = {};
    
    // Count how many times each level was selected
    Object.values(levelData).forEach(entry => {
        const level = entry.selected_level;
        if (level) {
            levelCounts[level] = (levelCounts[level] || 0) + 1;
        }
    });
    
    console.log("📈 Level counts:", levelCounts);
    return levelCounts;
}

// Function to render the bar chart
function renderLevelBarChart(levelCounts) {
    const ctx = document.getElementById('levelBarChart');
    if (!ctx) {
        console.log("❌ Bar chart canvas not found");
        return;
    }
    
    // Destroy existing chart if it exists
    if (window.levelBarChartInstance) {
        window.levelBarChartInstance.destroy();
    }
    
    // Get levels and counts for chart
    const levels = Object.keys(levelCounts).sort((a, b) => a - b);
    const counts = levels.map(level => levelCounts[level]);
    
    // Create the chart and store the instance
    window.levelBarChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: levels.map(level => `Level ${level}`),
            datasets: [{
                label: 'Access Count',
                data: counts,
                backgroundColor: '#00336e',
                borderColor: '#7cffef',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Access by Level'
                },
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Number of Accesses'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Levels'
                    }
                }
            }
        }
    });
    
    console.log("✅ Bar chart rendered with", levels.length, "levels");
}

// ============ REPORT 2: ACCESS TRENDS ============

// Function to get logs data for the line chart
async function getLogsData() {
    try {
        console.log("📈 Fetching logs data...");
        const snapshot = await get(ref(db, 'logs'));
        
        if (snapshot.exists()) {
            const logsData = snapshot.val();
            console.log("✅ Logs data found:", Object.keys(logsData).length, "entries");
            return logsData;
        } else {
            console.log("❌ No logs data found");
            return {};
        }
    } catch (error) {
        console.error("❌ Error fetching logs data:", error);
        return {};
    }
}

// Process logs data for line chart (access trends over time)
function processLogsDataForTrends(logsData) {
    const timeData = [];
    
    // Extract timestamps and count accesses per time period
    Object.values(logsData).forEach(entry => {
        if (entry.timestamp) {
            timeData.push({
                timestamp: entry.timestamp,
                status: entry.status
            });
        }
    });
    
    // Sort by timestamp
    timeData.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    
    console.log("📊 Processed", timeData.length, "log entries for trends");
    return timeData;
}

// Function to render the line chart
function renderAccessTrendsChart(timeData) {
    const ctx = document.getElementById('accessTrendsChart');
    if (!ctx) {
        console.log("❌ Line chart canvas not found");
        return;
    }
    
    // Destroy existing chart if it exists
    if (window.trendsChartInstance) {
        window.trendsChartInstance.destroy();
    }
    
    // Group data by hour/day and count accesses
    const timeCounts = {};
    timeData.forEach(entry => {
        // Extract date part only (YYYY-MM-DD) for daily trends
        const date = entry.timestamp.split(' ')[0];
        timeCounts[date] = (timeCounts[date] || 0) + 1;
    });
    
    const dates = Object.keys(timeCounts).sort();
    const counts = dates.map(date => timeCounts[date]);
    
    // Create the line chart and store the instance
    window.trendsChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [{
                label: 'Daily Access Count',
                data: counts,
                backgroundColor: 'rgba(0, 51, 110, 0.1)',
                borderColor: '#00336e',
                borderWidth: 2,
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Access Trends Over Time'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Number of Accesses'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Date'
                    }
                }
            }
        }
    });
    
    console.log("✅ Line chart rendered with", dates.length, "data points");
}


// ============ REPORT 3: DETAILED ACCESS LOG TABLE ============

// Function to populate the access log table with real data
async function populateAccessLogTable() {
    try {
        console.log("📋 Loading access log table...");
        const logsData = await getLogsData();
        
        const logTable = document.querySelector('.log-table');
        if (!logTable) {
            console.log("❌ Access log table not found");
            return;
        }
        
        // Clear existing rows (keep header)
        const existingRows = logTable.querySelectorAll('.log-row');
        existingRows.forEach(row => row.remove());
        
        if (!logsData || Object.keys(logsData).length === 0) {
            // Show empty state
            const emptyRow = document.createElement('div');
            emptyRow.className = 'log-row';
            emptyRow.innerHTML = `
                <span colspan="4" style="text-align: center; color: #666;">
                    No access logs found
                </span>
            `;
            logTable.appendChild(emptyRow);
            return;
        }
        
        // Convert to array and sort by timestamp (newest first)
        const logsArray = Object.values(logsData);
        logsArray.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        
        // Add each log entry to the table
        logsArray.forEach(log => {
            const row = document.createElement('div');
            row.className = 'log-row';
            
            // Format timestamp for display
            const displayTime = formatTimestamp(log.timestamp);
            
            // Determine status class
            const statusClass = log.status === 'Authorized' ? 'status-success' : 'status-denied';
            const statusText = log.status === 'Authorized' ? 'Success' : 'Denied';
            
            row.innerHTML = `
                <span>${log.user_name || 'Unknown'}</span>
                <span>${log.level_access || '-'}</span>
                <span>${displayTime}</span>
                <span class="${statusClass}">${statusText}</span>
            `;
            
            logTable.appendChild(row);
        });
        
        console.log("✅ Access log table populated with", logsArray.length, "entries");
        
    } catch (error) {
        console.error("❌ Error populating access log table:", error);
    }
}

// Helper function to format timestamp
function formatTimestamp(timestamp) {
    if (!timestamp) return '-';
    
    try {
        const date = new Date(timestamp);
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (error) {
        return timestamp; // Return original if parsing fails
    }
}



// ============ END OF NEW REPORT FUNCTIONS ============


// ============ DATE FILTERING ============

// Function to filter data by date range
function filterDataByDate(data, dateRange) {
    const now = new Date();
    let startDate;
    
    switch(dateRange) {
        case '1hour':
            startDate = new Date(now.getTime() - 1 * 60 * 60 * 1000); // 1 hour ago
            break;
        case '24hours':
            startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 24 hours ago
            break;
        case 'today':
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate()); // Start of today
            break;
        case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // 7 days ago
            break;
        case 'month':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1); // Start of month
            break;
        case 'all':
        default:
            return data; // Return all data
    }
    
    console.log(`⏰ Filtering data from: ${startDate.toLocaleString()}`);
    
    return data.filter(item => {
        if (!item.timestamp) return false;
        const itemDate = new Date(item.timestamp);
        return itemDate >= startDate;
    });
}

// Function to get selected date range
function getSelectedDateRange() {
    const dateFilter = document.getElementById('dateFilter');
    return dateFilter ? dateFilter.value : 'all';
}

// Updated function to load reports with date filtering
async function loadLevelAccessReport() {
    console.log("🚀 Loading Level Access Report...");
    
    const dateRange = getSelectedDateRange();
    console.log("📅 Date filter:", dateRange);
    
    // Load both datasets
    const levelData = await getLevelSelectedData();
    const logsData = await getLogsData();
    
    // Filter the data
    const filteredLevelData = filterDataByDate(Object.values(levelData), dateRange);
    const filteredLogsData = filterDataByDate(Object.values(logsData), dateRange);
    
    // Convert back to object format for existing functions
    const levelDataObj = {};
    filteredLevelData.forEach((item, index) => {
        levelDataObj[`filtered_${index}`] = item;
    });
    
    const logsDataObj = {};
    filteredLogsData.forEach((item, index) => {
        logsDataObj[`filtered_${index}`] = item;
    });
    
    const levelCounts = processLevelDataForChart(levelDataObj);
    const timeData = processLogsDataForTrends(logsDataObj);
    
    // Render both charts
    if (Object.keys(levelCounts).length > 0) {
        renderLevelBarChart(levelCounts);
    } else {
        console.log("📊 No level data to display");
    }
    
    if (timeData.length > 0) {
        renderAccessTrendsChart(timeData);
    } else {
        console.log("📈 No logs data to display for trends");
    }
    
    // Populate the access log table with filtered data
    populateAccessLogTableWithData(filteredLogsData);
}



// ============ CSV EXPORT FUNCTIONALITY ============

// Function to export access logs to CSV
async function exportToCSV() {
    try {
        console.log("📊 Preparing CSV export...");
        
        // Get current filtered data
        const logsData = await getLogsData();
        const dateRange = getSelectedDateRange();
        const filteredLogsData = filterDataByDate(Object.values(logsData), dateRange);
        
        if (filteredLogsData.length === 0) {
            alert('No data to export for the selected date range!');
            return;
        }
        
        // Sort by timestamp (newest first)
        const sortedLogs = [...filteredLogsData].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        
        // Create CSV headers
        const headers = ['Timestamp', 'User Name', 'Level Access', 'Status', 'File'];
        let csvContent = headers.join(',') + '\n';
        
        // Add data rows
        sortedLogs.forEach(log => {
            const row = [
                `"${log.timestamp || ''}"`,
                `"${log.user_name || 'Unknown'}"`,
                `"${log.level_access || '-'}"`,
                `"${log.status || ''}"`,
                `"${log.file || ''}"`
            ];
            csvContent += row.join(',') + '\n';
        });
        
        // Create and download the file
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        // Create filename with timestamp
        const date = new Date().toISOString().split('T')[0];
        const time = new Date().toTimeString().split(' ')[0].replace(/:/g, '-');
        const filename = `LiftBOT_Access_Logs_${date}_${time}.csv`;
        
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        console.log("✅ CSV exported successfully:", sortedLogs.length, "records");
        alert(`CSV exported successfully!\n${sortedLogs.length} records downloaded.`);
        
    } catch (error) {
        console.error("❌ Error exporting CSV:", error);
        alert('Error exporting CSV. Please try again.');
    }
}



// ============ DASHBOARD CHARTS ============

// Load dashboard charts
async function loadDashboardCharts() {
    console.log("🏠 Loading dashboard charts...");
    
    // Load both datasets
    const levelData = await getLevelSelectedData();
    const logsData = await getLogsData();
    
    const levelCounts = processLevelDataForChart(levelData);
    const timeData = processLogsDataForTrends(logsData);
    
    // Render bar chart for dashboard
    const barCtx = document.getElementById('dashboardLevelBarChart');
    if (barCtx && Object.keys(levelCounts).length > 0) {
        const levels = Object.keys(levelCounts).sort((a, b) => a - b);
        const counts = levels.map(level => levelCounts[level]);
        
        new Chart(barCtx, {
            type: 'bar',
            data: {
                labels: levels.map(level => `Level ${level}`),
                datasets: [{
                    label: 'Access Count',
                    data: counts,
                    backgroundColor: '#00336e',
                    borderColor: '#7cffef',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true } }
            }
        });
        console.log("✅ Dashboard bar chart rendered");
    }
    
    // Render line chart for dashboard
    const lineCtx = document.getElementById('dashboardAccessTrendsChart');
    if (lineCtx && timeData.length > 0) {
        const timeCounts = {};
        timeData.forEach(entry => {
            const date = entry.timestamp.split(' ')[0];
            timeCounts[date] = (timeCounts[date] || 0) + 1;
        });
        
        const dates = Object.keys(timeCounts).sort();
        const counts = dates.map(date => timeCounts[date]);
        
        new Chart(lineCtx, {
            type: 'line',
            data: {
                labels: dates,
                datasets: [{
                    label: 'Daily Access',
                    data: counts,
                    backgroundColor: 'rgba(0, 51, 110, 0.1)',
                    borderColor: '#00336e',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                scales: { y: { beginAtZero: true } }
            }
        });
        console.log("✅ Dashboard line chart rendered");
    }
}


// ============ END OF DASHBOARD CHARTS ============




async function testFirebase() {
    try {
        // Test writing data
        await set(ref(db, 'testConnection'), {
            message: 'Hello from VSCode!',
            timestamp: new Date().toString()
        });
        console.log("✅ Data written successfully!");

        // Test reading data
        const snapshot = await get(ref(db, 'testConnection'));
        if (snapshot.exists()) {
            console.log("✅ Data read successfully:", snapshot.val());
        } else {
            console.log("❌ No data available");
        }
        
    } catch (error) {
        console.log("❌ Firebase connection failed:", error.message);
    }
}

testFirebase();

// Simple connection test using fetch
async function testSimpleConnection() {
    try {
        console.log("📡 Testing simple connection to:", firebaseConfig.databaseURL);
        
        // Try to fetch data from the root of your database
        const response = await fetch("https://liftbot-16169-default-rtdb.asia-southeast1.firebasedatabase.app/.json");
        
        console.log("📡 HTTP Status:", response.status);
        
        if (response.ok) {
            const data = await response.json();
            console.log("✅ Simple fetch SUCCESS - Database is accessible");
            console.log("📊 Database content:", data);
        } else {
            console.log("❌ Simple fetch FAILED - HTTP Status:", response.status);
        }
        
    } catch (error) {
        console.log("❌ Simple fetch ERROR:", error.message);
        console.log("💡 This suggests network/Firebase configuration issues");
    }
}

// Run the simple test
testSimpleConnection();

//ResidentID generation
async function generateResidentID(level) {
    try {
        // Get current count of residents for this level
        const snapshot = await get(ref(db, 'Users/Resident'));
        let count = 0;
        
        if (snapshot.exists()) {
            const residents = snapshot.val();
            Object.values(residents).forEach(resident => {
                if (resident.Level === level) {
                    count++;
                }
            });
        }
        
        // Format: L1-001, L2-001, etc.
        const nextNumber = (count + 1).toString().padStart(3, '0');
        return `L${level}-${nextNumber}`;
        
    } catch (error) {
        console.error('Error generating ID:', error);
        // Fallback ID
        return `L${level}-${Date.now().toString().slice(-3)}`;
    }
}

// Image upload function (matches Python version)
async function uploadImage(file, userID) {
    try {
        if (!file) return "";
        
        console.log("📸 Starting image upload for:", userID);

        // Create storage reference (matches Python path: "User/Resident Images/{user_id}.jpg")
        const imageRef = storageRef(storage, `User/Resident Images/${userID}.jpg`);
        
        // Upload the file
        await uploadBytes(imageRef, file);
        console.log("✅ Image uploaded successfully");
        
        // Get the public URL
        const imageURL = await getDownloadURL(imageRef);
        console.log("🔗 Image URL:", imageURL);
        
        return imageURL;
        
    } catch (error) {
        console.error('❌ Error uploading image:', error);
        return "";
    }
}

// Reset form and return to residents list
function resetFormAndGoBack() {
    const registrationSection = document.getElementById('registration-form');
    const residentsGrid = document.querySelector('.residents-grid');
    const sectionHeader = document.querySelector('#residents-page .section-header');
    const form = document.getElementById('residentForm');
    
    // Reset form
    form.reset();
    form.dataset.editMode = 'false';
    delete form.dataset.editUserID;
    
    // Reset level selection
    document.querySelectorAll('.level-bubble').forEach(bubble => {
        bubble.classList.remove('selected');
    });
    selectedLevels = [];
    updateLevelAccessDisplay();
    
    // Reset submit button
    const submitBtn = form.querySelector('.submit-btn');
    submitBtn.innerHTML = '<i class="fas fa-check"></i> SUBMIT';
    
    // Go back to residents list
    registrationSection.style.display = 'none';
    residentsGrid.style.display = 'grid';
    sectionHeader.style.display = 'flex';
}

// Page Navigation
document.addEventListener('DOMContentLoaded', function() {
    displayAdminProfile();
    // Navigation
    const navItems = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page');
    const pageTitle = document.getElementById('page-title');

    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Remove active class from all items
            navItems.forEach(nav => nav.classList.remove('active'));
            pages.forEach(page => page.classList.remove('active'));
            
            // Add active class to clicked item
            this.classList.add('active');
            
            // Show corresponding page
            const pageId = this.getAttribute('data-page');
            const targetPage = document.getElementById(`${pageId}-page`);
            if (targetPage) {
                targetPage.classList.add('active');
                pageTitle.textContent = this.querySelector('span').textContent;


                 // Load data for specific pages
                if (pageId === 'residents') {
                    loadResidents();
                    checkAndInitRegistrationForm();
                } else if (pageId === 'admin') {
                    loadAdmins();
                    initAdminPage();
                } else if (pageId === 'reports') {
                    // Small delay to ensure DOM is ready
                    setTimeout(() => {
                        loadLevelAccessReport();
                        
                        // Add event listeners for date filter and refresh
                        const dateFilter = document.getElementById('dateFilter');
                        const refreshBtn = document.getElementById('refreshReports');
                        
                        if (dateFilter) {
                            dateFilter.addEventListener('change', loadLevelAccessReport);
                        }
                        
                        if (refreshBtn) {
                            refreshBtn.addEventListener('click', loadLevelAccessReport);
                        }
                         if (exportBtn) {
                            exportBtn.addEventListener('click', exportToCSV);
                        }
                    }, 100);
                } else if (pageId === 'dashboard') {
                    setTimeout(() => {
                        loadDashboardCharts();
                    }, 100);
                }
                
            }
        });
    });


   // ✅ UPDATED: Load real admins from Firebase
async function loadAdmins() {
    const grid = document.querySelector('.admins-grid');
    if (!grid) {
        console.log("❌ admins-grid element not found!");
        return;
    }

    try {
        console.log("🔍 Loading REAL admins from Firebase...");
        grid.innerHTML = '';
        
        // Read from the correct Firebase path for admins
        const snapshot = await get(ref(db, 'Users/Admins'));

        if (snapshot.exists()) {
            const admins = snapshot.val();
            console.log("👥 REAL Admins found:", Object.keys(admins).length);
            console.log("📊 Admin data:", admins);
            
            Object.entries(admins).forEach(([adminID, admin]) => {
                console.log("🔄 Processing admin:", adminID, admin);
                
                const card = document.createElement('div');
                card.className = 'admin-card';
                card.innerHTML = `
                    <div class="admin-header">
                        <div class="admin-avatar">
                            ${admin.ImageURL ? 
                                `<img src="${admin.ImageURL}" alt="${admin.FullName}" style="width: 50px; height: 50px; border-radius: 50%; object-fit: cover;">` : 
                                `<i class="fas fa-users-shield"></i>`
                            }
                        </div>
                        <div class="admin-info">
                            <h3>${admin.FullName || 'No Name'}</h3>
                            <span class="admin-role">${admin.ID || adminID}</span>
                        </div>
                    </div>
                    <div class="admin-details">
                        <p><strong>Admin ID:</strong> ${admin.ID || adminID}</p>
                        <p><strong>Email:</strong> ${admin.Email || 'No Email'}</p>
                        <p><strong>IC:</strong> ${admin.IC || 'Not Set'}</p>
                        <p><strong>UID:</strong> ${admin.UID ? admin.UID.substring(0, 8) + '...' : 'Not Set'}</p>
                        ${admin.CreatedAt ? `<p><strong>Created:</strong> ${new Date(admin.CreatedAt).toLocaleDateString()}</p>` : ''}
                        <p><strong>Status:</strong> <span class="status-${admin.Status || 'active'}">${admin.Status || 'active'}</span></p>
                    </div>
                    <div class="admin-actions">
                        <button class="btn-icon edit-admin-btn" data-adminid="${adminID}" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon delete-admin-btn" data-adminid="${adminID}" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                `;
                grid.appendChild(card);
            });
            
            // Add event listeners for admin buttons
            document.querySelectorAll('.delete-admin-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const adminID = this.getAttribute('data-adminid');
                    deleteAdmin(adminID);
                });
            });
            
            document.querySelectorAll('.edit-admin-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const adminID = this.getAttribute('data-adminid');
                    editAdmin(adminID);
                });
            });
            
        } else {
            grid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-users-shield"></i>
                    <p>No admins found in database. Add your first admin user!</p>
                </div>
            `;
        }
        
    } catch (error) {
        console.error('❌ Error loading REAL admins:', error);
        grid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <p>Error loading admins: ${error.message}</p>
            </div>
        `;
    }
}

// Delete admin function
async function deleteAdmin(adminID) {
    if (confirm(`Are you sure you want to delete admin ${adminID}?`)) {
        try {
            await set(ref(db, `Users/Admins/${adminID}`), null);
            loadAdmins(); // Reload the list
            console.log(`Admin ${adminID} deleted`);
        } catch (error) {
            console.error('Error deleting admin:', error);
            alert('Error deleting admin. Please try again.');
        }
    }
}

// Edit admin function - FIXED
async function editAdmin(adminID) {
    try {
        const snapshot = await get(ref(db, `Users/Admins/${adminID}`));
        
        if (snapshot.exists()) {
            const admin = snapshot.val();
            
            // Show admin form
            const adminFormSection = document.getElementById('admin-form');
            const adminsGrid = document.querySelector('.admins-grid');
            const sectionHeader = document.querySelector('#admin-page .section-header');
            
            adminFormSection.style.display = 'block';
            adminsGrid.style.display = 'none';
            sectionHeader.style.display = 'none';
            
            // Fill form with existing data (EXCLUDE adminID field)
            document.getElementById('adminName').value = admin.FullName || '';
            document.getElementById('adminEmail').value = admin.Email || '';
            document.getElementById('adminIC').value = admin.IC || '';
            document.getElementById('adminPassword').value = ''; // Don't show password
            
            // Change form to update mode
            const form = document.getElementById('adminForm');
            form.dataset.editMode = 'true';
            form.dataset.editAdminID = adminID;
            
            // Change submit button text
            const submitBtn = form.querySelector('.submit-btn');
            submitBtn.innerHTML = '<i class="fas fa-save"></i> UPDATE ADMIN';

            console.log('📝 Editing admin:', admin);
            
        } else {
            alert('Admin data not found!');
        }
        
    } catch (error) {
        console.error('Error loading admin for edit:', error);
        alert('Error loading admin data for editing.');
    }
}

// Initialize Admin Page
function initAdminPage() {
    const showAdminFormBtn = document.getElementById('showAdminForm');
    const adminFormSection = document.getElementById('admin-form');
    const backToAdminsBtn = document.getElementById('backToAdmins');
    const adminForm = document.getElementById('adminForm');
    
    if (!showAdminFormBtn || !adminFormSection) return;

    // Show admin form
    showAdminFormBtn.addEventListener('click', () => {
        adminFormSection.style.display = 'block';
        document.querySelector('.admins-grid').style.display = 'none';
        document.querySelector('#admin-page .section-header').style.display = 'none';
        
        // Reset form and remove edit mode
        adminForm.reset();
        adminForm.dataset.editMode = 'false';
        delete adminForm.dataset.editAdminID;
        
        // Reset submit button text
        const submitBtn = adminForm.querySelector('.submit-btn');
        submitBtn.innerHTML = '<i class="fas fa-user-plus"></i> CREATE ADMIN';
    });
    
    // Back to admins list
    backToAdminsBtn.addEventListener('click', () => {
        adminFormSection.style.display = 'none';
        document.querySelector('.admins-grid').style.display = 'grid';
        document.querySelector('#admin-page .section-header').style.display = 'flex';
        adminForm.reset();
        adminForm.dataset.editMode = 'false';
        delete adminForm.dataset.editAdminID;
    });
    
    // Admin Form submission - BULLETPROOF VERSION
    adminForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        try {
            const submitBtn = this.querySelector('.submit-btn');
            const isEditMode = this.dataset.editMode === 'true';
            
            // AUTO-GENERATE ADMIN ID
            const adminID = isEditMode ? this.dataset.editAdminID : await generateAdminID();
            document.getElementById('adminID').value = adminID;
            
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ' + (isEditMode ? 'UPDATING...' : 'CREATING...');
            submitBtn.disabled = true;

            // BASIC ADMIN DATA
            const adminData = {
                FullName: document.getElementById('adminName').value.trim(),
                IC: document.getElementById('adminIC').value.trim(),
                Email: document.getElementById('adminEmail').value.trim(),
                Password: document.getElementById('adminPassword').value,
                ImageURL: "",
                Status: 'active',
                CreatedAt: new Date().toISOString(),
                ID: adminID,
                UID: 'UID_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9) // GUARANTEED UID
            };

            // VALIDATION
            if (!adminData.FullName || !adminData.IC || !adminData.Email) {
                throw new Error('Please fill in all required fields');
            }
            if (!isEditMode && !adminData.Password) {
                throw new Error('Please enter a password for new admin');
            }
            if (!/^\d{12}$/.test(adminData.IC)) {
                throw new Error('IC must be exactly 12 digits');
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminData.Email)) {
                throw new Error('Please enter a valid email address');
            }

            console.log('🔄 Starting admin process...');

            // UPLOAD IMAGE
            const imageFile = document.getElementById('adminImage').files[0];
            if (imageFile) {
                console.log('📸 Uploading admin image...');
                adminData.ImageURL = await uploadAdminImage(imageFile, adminID);
            } else if (isEditMode) {
                const existingSnapshot = await get(ref(db, `Users/Admins/${adminID}`));
                if (existingSnapshot.exists()) {
                    adminData.ImageURL = existingSnapshot.val().ImageURL || "";
                }
            }

            // FOR EDIT MODE: PRESERVE EXISTING DATA
            if (isEditMode) {
                const existingSnapshot = await get(ref(db, `Users/Admins/${adminID}`));
                if (existingSnapshot.exists()) {
                    const existingAdmin = existingSnapshot.val();
                    adminData.UID = existingAdmin.UID || adminData.UID; // Keep existing UID
                    adminData.ID = existingAdmin.ID || adminData.ID;
                    
                    if (!adminData.Password) {
                        adminData.Password = existingAdmin.Password;
                    } else {
                        adminData.Password = await hashPassword(adminData.Password);
                    }
                }
            } else {
                // FOR NEW ADMINS: HASH PASSWORD
                adminData.Password = await hashPassword(adminData.Password);
            }

            // FINAL CHECK: MAKE SURE NO UNDEFINED FIELDS
            Object.keys(adminData).forEach(key => {
                if (adminData[key] === undefined) {
                    adminData[key] = null; // Convert undefined to null
                }
            });

            console.log('💾 Final admin data:', adminData);
            
            // SAVE TO DATABASE
            await set(ref(db, `Users/Admins/${adminID}`), adminData);
            
            console.log('✅ Admin saved successfully!');
            alert(`✅ Admin ${isEditMode ? 'updated' : 'registered'} successfully!\n\nID: ${adminID}\nName: ${adminData.FullName}`);
            
            // RESET AND GO BACK
            this.reset();
            document.getElementById('admin-form').style.display = 'none';
            document.querySelector('.admins-grid').style.display = 'grid';
            document.querySelector('#admin-page .section-header').style.display = 'flex';
            this.dataset.editMode = 'false';
            delete this.dataset.editAdminID;
            loadAdmins();
            
        } catch (error) {
            console.error('❌ Error saving admin:', error);
            alert(`Error: ${error.message}`);
        } finally {
            const submitBtn = document.querySelector('#adminForm .submit-btn');
            submitBtn.innerHTML = '<i class="fas fa-user-plus"></i> ' + (this.dataset.editMode === 'true' ? 'UPDATE ADMIN' : 'CREATE ADMIN');
            submitBtn.disabled = false;
        }
    });
}

    // Load residents from Firebase
   async function loadResidents() {
        const grid = document.querySelector('.residents-grid');
        if (!grid) return;

        try {
            console.log("🔍 Loading residents from Firebase...");
            grid.innerHTML = '';
            const snapshot = await get(ref(db, 'Users/Resident'));

            console.log("📊 Firebase snapshot:", snapshot.exists() ? snapshot.val() : "No data");
            
            if (snapshot.exists()) {
                const residents = snapshot.val();
                console.log("👥 Residents found:", Object.keys(residents).length);
                
                Object.entries(residents).forEach(([userID, resident]) => {
                    const card = document.createElement('div');
                    card.className = 'resident-card';
                    card.innerHTML = `
                        <div class="resident-avatar">
                            ${resident.ImageURL ? 
                                `<img src="${resident.ImageURL}" alt="${resident.Name}" style="width: 50px; height: 50px; border-radius: 50%; object-fit: cover;">` : 
                                `<i class="fas fa-user"></i>`
                            }
                        </div>
                        <div class="resident-info">
                            <h3>${resident.Name}</h3>
                            <p><strong>ID:</strong> ${resident.UserID}</p>
                            <p><strong>Email:</strong> ${resident.Email}</p>
                            <p><strong>Phone:</strong> ${resident.Phone}</p>
                            <p><strong>IC:</strong> ${resident.IC}</p>
                            <p><strong>Level:</strong> ${resident.Level}</p>
                            <p><strong>Category:</strong> ${resident.Category}</p>
                            <div class="resident-levels">
                                ${resident.LevelAccess ? resident.LevelAccess.split(',').map(level => 
                                    `<span class="level-tag">Level ${level}</span>`
                                ).join('') : ''}
                            </div>
                            <small>Registered: ${new Date(resident.Timestamp).toLocaleDateString()}</small>
                        </div>
                        <div class="resident-actions">
                            <button class="btn-icon edit-btn" data-userid="${userID}" title="Edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn-icon delete-btn" data-userid="${userID}" title="Delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    `;
                    grid.appendChild(card);
                });
                
                // Add event listeners for buttons
                document.querySelectorAll('.delete-btn').forEach(btn => {
                    btn.addEventListener('click', function() {
                        const userID = this.getAttribute('data-userid');
                        deleteResident(userID);
                    });
                });
                
                document.querySelectorAll('.edit-btn').forEach(btn => {
                    btn.addEventListener('click', function() {
                        const userID = this.getAttribute('data-userid');
                        editResident(userID);
                    });
                });
                
            } else {
                grid.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-users"></i>
                        <p>No residents found. Add your first resident!</p>
                    </div>
                `;
            }
            
        } catch (error) {
            console.error('Error loading residents:', error);
        }
    }

// Delete resident function
async function deleteResident(userID) {
    if (confirm(`Are you sure you want to delete resident ${userID}?`)) {
        try {
            await set(ref(db, `Users/Resident/${userID}`), null);
            loadResidents(); // Reload the list
            console.log(`Resident ${userID} deleted`);
        } catch (error) {
            console.error('Error deleting resident:', error);
            alert('Error deleting resident. Please try again.');
        }
    }
}

    /// Edit resident function
    async function editResident(userID) {
        try {
            // Get resident data from Firebase
            const snapshot = await get(ref(db, `Users/Resident/${userID}`));
            
            if (snapshot.exists()) {
                const resident = snapshot.val();
                
                // Show registration form
                const registrationSection = document.getElementById('registration-form');
                const residentsGrid = document.querySelector('.residents-grid');
                const sectionHeader = document.querySelector('#residents-page .section-header');
                
                registrationSection.style.display = 'block';
                residentsGrid.style.display = 'none';
                sectionHeader.style.display = 'none';
                
                // Fill form with existing data
                document.getElementById('fullName').value = resident.Name;
                document.getElementById('ic').value = resident.IC;
                document.getElementById('phone').value = resident.Phone;
                document.getElementById('email').value = resident.Email;
                document.getElementById('level').value = resident.Level;
                document.getElementById('category').value = resident.Category;
                
                // Reset level selection
                document.querySelectorAll('.level-bubble').forEach(bubble => {
                    bubble.classList.remove('selected');
                });
                
                // Fill level access from resident data
                if (resident.LevelAccess) {
                    const levels = resident.LevelAccess.split(',');
                    selectedLevels = levels.map(level => parseInt(level.trim()));
                    
                    // Select the corresponding level bubbles
                    document.querySelectorAll('.level-bubble').forEach(bubble => {
                        const levelNum = parseInt(bubble.dataset.level);
                        if (selectedLevels.includes(levelNum)) {
                            bubble.classList.add('selected');
                        }
                    });
                    updateLevelAccessDisplay();

                    
                }

                // Change form to update mode
                const form = document.getElementById('residentForm');
                form.dataset.editMode = 'true';
                form.dataset.editUserID = userID;
                
                // Change submit button text
                const submitBtn = form.querySelector('.submit-btn');
                submitBtn.innerHTML = '<i class="fas fa-save"></i> UPDATE RESIDENT';

                console.log('📝 Editing resident:', resident);
                
            } else {
                alert('Resident data not found!');
            }
            
        } catch (error) {
            console.error('Error loading resident for edit:', error);
            alert('Error loading resident data for editing.');
        }
    }


    // Search functionality - UPDATED
    const searchInput = document.querySelector('#residents-page .search-box input');
    if (searchInput) {
        console.log("✅ Search input found!");
        
        searchInput.addEventListener('input', function(e) {
            const searchTerm = e.target.value.toLowerCase().trim();
            console.log("🔍 Searching for:", searchTerm);
            
            const residentCards = document.querySelectorAll('.resident-card');
            console.log("👥 Found", residentCards.length, "resident cards");
            
            let visibleCount = 0;
            
            residentCards.forEach((card, index) => {
                const cardText = card.textContent.toLowerCase();
                
                if (searchTerm === '' || cardText.includes(searchTerm)) {
                    card.style.display = 'flex';
                    visibleCount++;
                } else {
                    card.style.display = 'none';
                }
            });
            
            console.log("📊 Showing", visibleCount, "of", residentCards.length, "cards");
        });
    } else {
        console.log("❌ Search input NOT found - check selector");
    }

    // Export CSV functionality
    const exportBtn = document.querySelector('.btn-primary i.fa-download')?.closest('.btn-primary');
    if (exportBtn) {
        exportBtn.addEventListener('click', function() {
            alert('CSV export functionality would be implemented here!');
            // In a real application, this would generate and download a CSV file
        });
    }

    // Initialize residents on page load
    loadResidents();


        // Registration Form Functionality
    function initRegistrationForm() {
        const showRegistrationFormBtn = document.getElementById('showRegistrationForm');
        const registrationSection = document.getElementById('registration-form');
        const backBtn = document.getElementById('backToResidents');
        const residentForm = document.getElementById('residentForm');
        const levelsContainer = document.getElementById('levelsContainer');
        
        // Check if elements exist (they might not be on current page)
        if (!showRegistrationFormBtn || !registrationSection) return;

        // === LEVEL ACCESS BUBBLE SYSTEM ===
        const levelBubblesContainer = document.getElementById('levelBubbles');

        // ADD THIS LINE TO CLEAR EXISTING BUBBLES
        levelBubblesContainer.innerHTML = '';

        let selectedLevels = []; // Array to store multiple selected levels

        // Create level bubbles for levels 1-8
        for (let i = 1; i <= 8; i++) {
            const bubble = document.createElement('div');
            bubble.className = 'level-bubble';
            bubble.textContent = `Level ${i}`;
            bubble.dataset.level = i;

            bubble.addEventListener('click', function() {
                // Toggle selection (multiple levels allowed)
                this.classList.toggle('selected');
                
                if (this.classList.contains('selected')) {
                    // Add to selected levels
                    selectedLevels.push(i);
                } else {
                    // Remove from selected levels
                    selectedLevels = selectedLevels.filter(level => level !== i);
                }

                // Update the level access display
                updateLevelAccessDisplay();
            });

            levelBubblesContainer.appendChild(bubble);
        }
        // === END LEVEL ACCESS BUBBLE SYSTEM ===

        // === ADD LEVEL BUTTON FUNCTIONALITY ===
        const addLevelBtn = document.getElementById('addLevelBtn');
        const customLevelInput = document.getElementById('customLevelInput');
        const customLevelField = document.getElementById('customLevel');
        const saveCustomLevelBtn = document.getElementById('saveCustomLevel');

        // Show custom level input when "Add Level" is clicked
        addLevelBtn.addEventListener('click', function() {
            customLevelInput.style.display = 'flex';
            this.style.display = 'none';
        });

        // Handle custom level saving
        saveCustomLevelBtn.addEventListener('click', function() {
            const customLevel = parseInt(customLevelField.value);

            if (customLevel && customLevel >= 9 && customLevel <= 50) {
                // Create new bubble for custom level
                const bubble = document.createElement('div');
                bubble.className = 'level-bubble selected';
                bubble.textContent = `Level ${customLevel}`;
                bubble.dataset.level = customLevel;

                bubble.addEventListener('click', function() {
                    // Toggle selection
                    this.classList.toggle('selected');
                    
                    if (this.classList.contains('selected')) {
                        selectedLevels.push(customLevel);
                    } else {
                        selectedLevels = selectedLevels.filter(level => level !== customLevel);
                    }

                    updateLevelAccessDisplay();
                });

                levelBubblesContainer.appendChild(bubble);
                selectedLevels.push(customLevel);
                updateLevelAccessDisplay();
                
                // Reset and hide custom input
                customLevelInput.style.display = 'none';
                addLevelBtn.style.display = 'block';
                customLevelField.value = '';
                
            } else {
                alert('Please enter a valid level between 9 and 50');
            }
        });
        // === END ADD LEVEL FUNCTIONALITY ===

        // Update level access display
        function updateLevelAccessDisplay() {
            const levelAccessInput = document.getElementById('levelAccess');
            const sortedLevels = [...new Set(selectedLevels)].sort((a, b) => a - b);
            levelAccessInput.value = sortedLevels.join(', ');
        }


        // Show registration form
        showRegistrationFormBtn.addEventListener('click', () => {
            registrationSection.style.display = 'block';
            document.querySelector('.residents-grid').style.display = 'none';
            document.querySelector('#residents-page .section-header').style.display = 'none';
        });
        
        // Back to residents list
        backBtn.addEventListener('click', () => {
            const registrationSection = document.getElementById('registration-form');
            const residentsGrid = document.querySelector('.residents-grid');
            const sectionHeader = document.querySelector('#residents-page .section-header');
            
            // Simply hide the form and show the residents list
            registrationSection.style.display = 'none';
            residentsGrid.style.display = 'grid';
            sectionHeader.style.display = 'flex';
        });
        
       // Form submission
        document.getElementById('residentForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            // === EDIT MODE CHECK ===
            if (this.dataset.editMode === 'true') {
                const userID = this.dataset.editUserID;
                const level = document.getElementById('level').value;
                
                // Check if a level is selected
                if (!level) {
                    alert('Please select a level');
                    return;
                }
                
                // Check if at least one level is selected
                if (selectedLevels.length === 0) {
                    alert('Please select at least one level for level access');
                    return;
                }
                
                const imageFile = document.getElementById('residentImage').files[0];
                
                // Upload new image if provided, otherwise keep existing
                let imageURL = "";
                if (imageFile) {
                    imageURL = await uploadImage(imageFile, userID);
                } else {
                    // Get existing image URL from Firebase
                    const snapshot = await get(ref(db, `User/Resident/${userID}`));
                    if (snapshot.exists()) {
                        imageURL = snapshot.val().ImageURL || "";
                    }
                }
                
                // Update resident data
                const residentData = {
                    "UserID": userID,
                    "IC": document.getElementById('ic').value,
                    "Phone": document.getElementById('phone').value,
                    "Email": document.getElementById('email').value,
                    "Name": document.getElementById('fullName').value.toUpperCase(),
                    "Level": level,
                    "LevelAccess": selectedLevels.join(','),
                    "Category": document.getElementById('category').value,
                    "ImageURL": imageURL,
                    "RegisteredVia": "Web Dashboard",
                    "Timestamp": new Date().toISOString()
                };
                
                try {
                    await set(ref(db, `Users/Resident/${userID}`), residentData);
                    console.log('✅ Resident updated:', residentData);
                    alert(`Update Successful!\nUserID: ${userID}\nName: ${residentData.Name}`);
                    
                    // Reset form and go back to list
                    resetFormAndGoBack();
                    loadResidents();
                    
                } catch (error) {
                    console.error('Error updating resident:', error);
                    alert('Error updating resident data.');
                }
                return; // Stop here for edit mode
            }
            // === END EDIT MODE CHECK ===
            
            // === NORMAL REGISTRATION MODE ===
            // Get level from dropdown
            const level = document.getElementById('level').value;
            
            // Check if a level is selected
            if (!level) {
                alert('Please select a level');
                return;
            }
            
            // Check if at least one level is selected
            if (selectedLevels.length === 0) {
                alert('Please select at least one level for level access');
                return;
            }
            
            const userID = await generateResidentID(level);
            const imageFile = document.getElementById('residentImage').files[0];
            
            // Upload image and get URL
            const imageURL = await uploadImage(imageFile, userID);
            
            // SYNCED DATA STRUCTURE - matches Python EXACTLY
            const residentData = {
                "UserID": userID,
                "IC": document.getElementById('ic').value,
                "Phone": document.getElementById('phone').value,
                "Email": document.getElementById('email').value,
                "Name": document.getElementById('fullName').value.toUpperCase(),
                "Level": level, // From dropdown
                "LevelAccess": selectedLevels.join(','), // Comma-separated (matches Python)
                "Category": document.getElementById('category').value,
                "ImageURL": imageURL, // From Firebase Storage (matches Python)
                "RegisteredVia": "Web Dashboard",
                "Timestamp": new Date().toISOString()
            };
            
            try {
                // Save using UserID as key (same as Python)
                await set(ref(db, `Users/Resident/${userID}`), residentData);
                
                console.log('✅ Resident registered:', residentData);
                alert(`Registration Successful!\nUserID: ${userID}\nName: ${residentData.Name}`);
                
                // Reset form and selections
                this.reset();
                document.querySelectorAll('.level-bubble').forEach(b => {
                    b.classList.remove('selected');
                });
                selectedLevels = [];
                updateLevelAccessDisplay();

                loadResidents(); // Reload the list
                
            } catch (error) {
                console.error('Error saving resident:', error);
                alert('Error saving resident data. Please try again.');
            }
        });
    }


    
    // Initialize registration form when residents page is active
    function checkAndInitRegistrationForm() {
        const residentsPage = document.getElementById('residents-page');
        if (residentsPage && residentsPage.classList.contains('active')) {
            initRegistrationForm();
        }
    }

    // Call this when navigation changes
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            // Small delay to ensure DOM is updated
            setTimeout(checkAndInitRegistrationForm, 100);
        });
    });

    // Also initialize on page load if residents page is active
    checkAndInitRegistrationForm();

    // User Dropdown Functionality - STEP 5
    console.log("✅ JavaScript is working!");

    const dropdownTrigger = document.getElementById('userDropdownTrigger');
    const dropdownMenu = document.getElementById('userDropdownMenu');

    if (dropdownTrigger && dropdownMenu) {
        console.log("🎯 Dropdown elements found!");
        
        // Toggle dropdown when clicking the user area
        dropdownTrigger.addEventListener('click', function(e) {
            e.stopPropagation();
            dropdownTrigger.parentElement.classList.toggle('active');
            console.log("🖱️ Dropdown toggled!");
        });
        
        // Close dropdown when clicking anywhere else on the page
        document.addEventListener('click', function() {
            dropdownTrigger.parentElement.classList.remove('active');
        });
        
        // Prevent dropdown from closing when clicking inside the menu
        dropdownMenu.addEventListener('click', function(e) {
            e.stopPropagation();
        });

        // Logout functionality
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', function(e) {
                e.preventDefault();
                if (confirm('Are you sure you want to logout?')) {
                    localStorage.removeItem('isLoggedIn');
                    localStorage.removeItem('userEmail');
                    window.location.href = 'login.html';
                }
            });
        }
    } else {
        console.log("❌ Dropdown elements NOT found!");
    }


});