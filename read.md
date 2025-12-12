Excited to share my latest project: Building an Interactive Quiz & Prize Spin App for Kenafric's Luncheon! 🚀



Last week, on Dec 6, 2025, I deployed a Next.js + Firebase app for Kenafric's event. Users quizzed on Steam Energy Drink, then spun a wheel for prizes like T-shirts, notebooks, bottles, and bucket hats. It featured real-time admin tools for questions, submissions, and winners.



The app drove great engagement hundreds participated. But tight timelines led to load time issues on mobile during peaks. Here's what went wrong and my takeaways.



**Key Challenges:**

- **Client-Side Performance Hits:** Real-time Firebase listeners and computations caused 1-3s delays. Unoptimized bundles and animations amplified this on mobile.

- **Event Scalability Gaps:** Unpaginated queries spiked latency with concurrent users; no caching meant slow refreshes. Limited testing missed edges like prize exhaustion.

- **Security-Usability Balance:** Fingerprinting added overhead; admin lacked strong controls, and no offline support risked Wi-Fi issues.



The quiz-spin flow was fun, but loading feedback highlighted areas for improvement.



**Lessons Learned:**

1. **Optimize Performance Early:** Use Next.js code splitting, lazy loading, and SWR caching from day one. Profile with Lighthouse for <1s TTI—run audits per sprint.

2. **Add Testing Buffer:** Allocate 20-30% time for load tests (e.g., Artillery) simulating 100+ users. Beta on real devices/networks to catch Firebase slowdowns.

3. **Mobile-First for Events:** Compress assets (Next.js Image), offload ops to serverless, add Service Workers for offline. Test in event-like conditions.

4. **Simplify Security:** Swap heavy fingerprinting for CAPTCHA; enforce Firebase Rules. Privacy notices build trust.

5. **Modularize Code:** Split components, use Zustand for state, add TypeScript/tests. Env vars for configs refactor early to cut debt.

6. **Post-Event Analysis:** Review logs, survey users. Turn "slow loads" into wins like a faster v2.



This reinforced web dev's joy: creative problem-solving for real impact. What's your top tip for real-time app optimization? Let's connect! #WebDev #NextJS #Firebase #Performance #TechLessons #EventTech