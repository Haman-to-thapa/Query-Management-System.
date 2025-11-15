import { EscalationService } from './escalationService';

export class BackgroundService {
  private escalationService: EscalationService;
  private escalationInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.escalationService = EscalationService.getInstance();
  }

  start() {
    console.log('🚀 Starting background services...');
    
    // Check for escalations every 5 minutes
    this.escalationInterval = setInterval(async () => {
      await this.escalationService.checkForEscalations();
    }, 5 * 60 * 1000);

    // Initial check
    setTimeout(() => {
      this.escalationService.checkForEscalations();
    }, 10000); // Wait 10 seconds after startup
  }

  stop() {
    if (this.escalationInterval) {
      clearInterval(this.escalationInterval);
      this.escalationInterval = null;
    }
    console.log('🛑 Background services stopped.');
  }
}