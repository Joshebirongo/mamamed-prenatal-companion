import app from './app.js';
import { startDailyFollowUpScheduler } from './services/dailyFollowUpScheduler.js';

const PORT = process.env.API_PORT || process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`MamaMed API is running on port ${PORT}`);
    startDailyFollowUpScheduler();
});
