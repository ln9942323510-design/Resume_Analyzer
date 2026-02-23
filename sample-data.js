// Sample Resume Data for Testing
// Copy this into browser console to populate the resume builder with sample data

const sampleResumeData = {
    personal: {
        fullName: "Alex Thompson",
        title: "Senior Product Designer",
        email: "alex.thompson@email.com",
        phone: "+1 (555) 000-0000",
        location: "San Francisco, CA",
        linkedin: "linkedin.com/in/alexthompson",
        summary: "Results-driven Product Designer with 8+ years of experience in creating user-centered digital products for enterprise SaaS and consumer apps. Expert in design systems, interaction design, and rapid prototyping. Proven track record of increasing engagement and user satisfaction through data-informed design decisions."
    },
    experience: [
        {
            title: "Senior Product Designer",
            company: "TechNova Solutions",
            startDate: "March 2021",
            endDate: "Present",
            description: "Led the redesign of the core SaaS platform, resulting in a 25% increase in user engagement and 15% reduction in churn rate. Mentored junior designers and established a new comprehensive design system using Figma, improving handoff efficiency by 40%."
        },
        {
            title: "Product Designer",
            company: "Digital Innovations Inc",
            startDate: "January 2018",
            endDate: "February 2021",
            description: "Collaborated with engineering teams to ensure pixel-perfect implementation of complex user interface features. Conducted user research and usability testing with 50+ participants, leading to a 30% improvement in task completion rates."
        },
        {
            title: "UX/UI Designer",
            company: "Creative Studio",
            startDate: "June 2015",
            endDate: "December 2017",
            description: "Designed mobile and web applications for various clients across fintech, healthcare, and e-commerce sectors. Created wireframes, prototypes, and high-fidelity mockups that increased client satisfaction scores by 35%."
        }
    ],
    education: [
        {
            degree: "Bachelor of Fine Arts in Graphic Design",
            institution: "California College of the Arts",
            year: "2011 - 2015",
            gpa: "3.8/4.0"
        }
    ],
    skills: [
        "Figma",
        "Adobe Creative Suite",
        "Sketch",
        "Prototyping",
        "User Research",
        "Usability Testing",
        "Design Systems",
        "Interaction Design",
        "Wireframing",
        "HTML/CSS",
        "Agile Methodology",
        "Leadership"
    ],
    certifications: [
        "Google UX Design Professional Certificate (2023)",
        "Certified Usability Analyst (CUA) - Human Factors International (2020)",
        "Interaction Design Foundation - UX Management (2019)"
    ]
};

// To use this sample data:
// 1. Open the application in your browser
// 2. Open browser console (F12)
// 3. Copy and paste this entire file
// 4. Run: AppState.resumeData = sampleResumeData; App.render();
// 5. Navigate to Resume Builder to see the populated data

console.log('Sample resume data loaded! Run: AppState.resumeData = sampleResumeData; App.render();');
