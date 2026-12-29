import app from './app.js';
import { startDailyFollowUpScheduler } from './services/dailyFollowUpScheduler.js';

// Hosting platforms such as Render provide PORT dynamically.
const PORT = process.env.PORT || process.env.API_PORT || 3000;

app.listen(PORT, () => {
    console.log(`MamaMed API is running on port ${PORT}`);
    startDailyFollowUpScheduler();
});
