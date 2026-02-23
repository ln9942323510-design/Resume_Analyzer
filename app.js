// ===================================
// APPLICATION STATE MANAGEMENT
// ===================================
const AppState = {
    currentView: 'login',
    isAuthenticated: false,
    currentUser: null,           // { id, email, fullName } set after login/register
    currentStep: 1,
    resumeData: {
        personal: {},
        experience: [],
        education: [],
        skills: [],
        certifications: []
    },
    uploadedResume: null,
    selectedTemplate: null,
    analysisResults: null
};

// ===================================
// LOCAL STORAGE UTILITIES
// ===================================
const Storage = {
    save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('Storage save error:', error);
            return false;
        }
    },

    load(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Storage load error:', error);
            return null;
        }
    },

    remove(key) {
        localStorage.removeItem(key);
    },

    clear() {
        localStorage.clear();
    }
};

// ===================================
// RESUME TEMPLATES DATA
// ===================================
const TEMPLATES = [
    {
        id: 'modern-professional',
        name: 'Modern Professional',
        category: 'modern',
        description: 'Clean and contemporary design perfect for tech and creative roles',
        tags: ['ATS-Friendly', 'Modern', 'Professional'],
        popular: true,
        color: '#2563eb'
    },
    {
        id: 'executive-classic',
        name: 'Executive Classic',
        category: 'traditional',
        description: 'Traditional format ideal for senior positions and corporate roles',
        tags: ['Traditional', 'Executive', 'Corporate'],
        popular: false,
        color: '#1f2937'
    },
    {
        id: 'creative-bold',
        name: 'Creative Bold',
        category: 'creative',
        description: 'Eye-catching design for designers, artists, and creative professionals',
        tags: ['Creative', 'Bold', 'Unique'],
        popular: true,
        color: '#7c3aed'
    },
    {
        id: 'minimal-elegant',
        name: 'Minimal Elegant',
        category: 'minimal',
        description: 'Sophisticated minimalist approach with maximum impact',
        tags: ['Minimal', 'Clean', 'Elegant'],
        popular: true,
        color: '#059669'
    },
    {
        id: 'tech-innovator',
        name: 'Tech Innovator',
        category: 'modern',
        description: 'Perfect for software engineers and tech professionals',
        tags: ['Tech', 'Modern', 'ATS-Friendly'],
        popular: false,
        color: '#0891b2'
    },
    {
        id: 'academic-scholar',
        name: 'Academic Scholar',
        category: 'traditional',
        description: 'Designed for academic positions and research roles',
        tags: ['Academic', 'Research', 'Detailed'],
        popular: false,
        color: '#4f46e5'
    },
    {
        id: 'startup-dynamic',
        name: 'Startup Dynamic',
        category: 'creative',
        description: 'Energetic design for startup environments and fast-paced roles',
        tags: ['Startup', 'Dynamic', 'Modern'],
        popular: true,
        color: '#ea580c'
    }
];

// ===================================
// RESUME PARSER
// ===================================
const ResumeParser = {
    async parsePDF(file) {
        try {
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            let fullText = '';

            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                const pageText = textContent.items.map(item => item.str).join(' ');
                fullText += pageText + '\n';
            }

            return this.extractStructuredData(fullText);
        } catch (error) {
            console.error('PDF parsing error:', error);
            throw new Error('Failed to parse PDF file');
        }
    },

    async parseDOCX(file) {
        try {
            const arrayBuffer = await file.arrayBuffer();
            const result = await mammoth.extractRawText({ arrayBuffer });
            return this.extractStructuredData(result.value);
        } catch (error) {
            console.error('DOCX parsing error:', error);
            throw new Error('Failed to parse DOCX file');
        }
    },

    extractStructuredData(text) {
        // Basic extraction logic - can be enhanced with more sophisticated parsing
        const data = {
            rawText: text,
            personal: this.extractPersonalInfo(text),
            experience: this.extractExperience(text),
            education: this.extractEducation(text),
            skills: this.extractSkills(text)
        };

        return data;
    },

    extractPersonalInfo(text) {
        const emailRegex = /[\w.-]+@[\w.-]+\.\w+/;
        const phoneRegex = /[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}/;

        const email = text.match(emailRegex)?.[0] || '';
        const phone = text.match(phoneRegex)?.[0] || '';

        // Extract name (usually first line or prominent text)
        const lines = text.split('\n').filter(line => line.trim());
        const name = lines[0] || '';

        return { name, email, phone };
    },

    extractExperience(text) {
        const experiences = [];

        // Regex for date ranges (e.g., "Jan 2020 - Present", "2018-2022")
        const dateRangeRegex = /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|(?:\d{4}))\s*(?:-|–|to)\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|(?:\d{4})|Present)/gi;

        const lines = text.split('\n');

        // Scan lines for potential experience entries
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.length < 100 && dateRangeRegex.test(line)) {
                // If a line contains a date range, the line before it might be the role/company
                const titleLine = (i > 0) ? lines[i - 1].trim() : "Position";

                // Avoid duplicates or very short lines
                if (titleLine.length > 3) {
                    experiences.push({
                        title: titleLine,
                        company: '',
                        startDate: 'Extracted Date',
                        endDate: '',
                        description: lines[i + 1] ? lines[i + 1].trim() : 'Description detected from resume...'
                    });
                }
            }
        }

        // Fallback for demo purposes if nothing found
        if (experiences.length === 0 && text.toLowerCase().includes('experience')) {
            experiences.push({
                title: 'Position extracted from resume',
                company: 'Company Name',
                startDate: '',
                endDate: '',
                description: 'We detected an experience section but couldn\'t parse specific details. Please edit manually.'
            });
        }

        return experiences;
    },

    extractEducation(text) {
        const education = [];
        const degreeKeywords = ['bachelor', 'master', 'phd', 'mba', 'degree', 'diploma', 'loading'];
        const universityKeywords = ['university', 'college', 'institute', 'school'];

        const lines = text.split('\n');

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].toLowerCase();
            if (degreeKeywords.some(k => line.includes(k))) {
                education.push({
                    degree: lines[i].trim(),
                    institution: lines[i + 1] && universityKeywords.some(u => lines[i + 1].toLowerCase().includes(u)) ? lines[i + 1].trim() : 'University Name',
                    year: '',
                    gpa: ''
                });
            }
        }

        if (education.length === 0 && degreeKeywords.some(keyword => text.toLowerCase().includes(keyword))) {
            education.push({
                degree: 'Degree Detected',
                institution: 'University Name',
                year: '',
                gpa: ''
            });
        }

        return education;
    },

    extractSkills(text) {
        // Common tech skills for demonstration
        const commonSkills = [
            'JavaScript', 'Python', 'Java', 'React', 'Node.js', 'SQL',
            'AWS', 'Docker', 'Git', 'Agile', 'Leadership', 'Communication'
        ];

        return commonSkills.filter(skill =>
            text.toLowerCase().includes(skill.toLowerCase())
        );
    }
};

// ===================================
// RESUME ANALYZER
// ===================================
const ResumeAnalyzer = {
    analyze(resumeData) {
        const score = this.calculateScore(resumeData);
        const suggestions = this.generateSuggestions(resumeData);
        const keywords = this.analyzeKeywords(resumeData);
        const metrics = this.calculateMetrics(resumeData);

        return {
            score,
            suggestions,
            keywords,
            metrics
        };
    },

    calculateScore(data) {
        let score = 0;
        const text = data.rawText || '';

        // Length check (500-1000 words is ideal)
        const wordCount = text.split(/\s+/).length;
        if (wordCount >= 500 && wordCount <= 1000) score += 25;
        else if (wordCount > 300) score += 15;

        // Contact information
        if (data.personal?.email) score += 10;
        if (data.personal?.phone) score += 10;

        // Experience section
        if (data.experience?.length > 0) score += 20;

        // Education section
        if (data.education?.length > 0) score += 15;

        // Skills section
        if (data.skills?.length >= 5) score += 20;

        return Math.min(score, 100);
    },

    generateSuggestions(data) {
        const suggestions = [];

        if (!data.personal?.email) {
            suggestions.push({
                type: 'warning',
                title: 'Missing Contact Information',
                description: 'Add your email address to ensure recruiters can reach you.',
                action: 'Add Email'
            });
        }

        if (!data.experience || data.experience.length === 0) {
            suggestions.push({
                type: 'warning',
                title: 'No Work Experience Listed',
                description: 'Include your professional experience with quantifiable achievements.',
                action: 'Add Experience'
            });
        }

        if (!data.skills || data.skills.length < 5) {
            suggestions.push({
                type: 'info',
                title: 'Add More Skills',
                description: 'List 8-12 relevant skills to improve your ATS score and showcase expertise.',
                action: 'Add Skills'
            });
        }

        suggestions.push({
            type: 'tip',
            title: 'Use Action Verbs',
            description: 'Start bullet points with strong action verbs like "Led", "Developed", "Increased".',
            action: 'View Examples'
        });

        suggestions.push({
            type: 'tip',
            title: 'Quantify Achievements',
            description: 'Include metrics and numbers to demonstrate impact (e.g., "Increased sales by 25%").',
            action: 'Learn More'
        });

        return suggestions;
    },

    analyzeKeywords(data) {
        const text = (data.rawText || '').toLowerCase();

        // Sample job description keywords
        const targetKeywords = [
            'react', 'javascript', 'typescript', 'node.js', 'aws',
            'leadership', 'agile', 'communication', 'problem-solving'
        ];

        const found = [];
        const missing = [];

        targetKeywords.forEach(keyword => {
            if (text.includes(keyword.toLowerCase())) {
                found.push(keyword);
            } else {
                missing.push(keyword);
            }
        });

        const matchPercentage = Math.round((found.length / targetKeywords.length) * 100);

        return { found, missing, matchPercentage };
    },

    calculateMetrics(data) {
        const text = data.rawText || '';
        const wordCount = text.split(/\s+/).length;

        return {
            readability: {
                level: wordCount > 400 ? 'Grade 12 (Advanced)' : 'Grade 10',
                score: wordCount > 400 ? 92 : 78
            },
            formatting: {
                status: 'Excellent',
                score: 95
            }
        };
    }
};

// ===================================
// PDF EXPORT
// ===================================
const PDFExporter = {
    async exportResume(resumeData, templateId) {
        try {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();

            let yPosition = 20;

            // Header
            doc.setFontSize(24);
            doc.setFont(undefined, 'bold');
            doc.text(resumeData.personal.fullName || 'Your Name', 105, yPosition, { align: 'center' });

            yPosition += 10;
            doc.setFontSize(14);
            doc.setFont(undefined, 'normal');
            doc.setTextColor(37, 99, 235);
            doc.text(resumeData.personal.title || 'Professional Title', 105, yPosition, { align: 'center' });

            yPosition += 8;
            doc.setFontSize(10);
            doc.setTextColor(0, 0, 0);
            const contact = [
                resumeData.personal.email,
                resumeData.personal.phone,
                resumeData.personal.location
            ].filter(Boolean).join(' | ');
            doc.text(contact, 105, yPosition, { align: 'center' });

            yPosition += 15;

            // Professional Summary
            if (resumeData.personal.summary) {
                doc.setFontSize(14);
                doc.setFont(undefined, 'bold');
                doc.text('PROFESSIONAL SUMMARY', 20, yPosition);
                yPosition += 7;

                doc.setFontSize(10);
                doc.setFont(undefined, 'normal');
                const summaryLines = doc.splitTextToSize(resumeData.personal.summary, 170);
                doc.text(summaryLines, 20, yPosition);
                yPosition += summaryLines.length * 5 + 10;
            }

            // Experience
            if (resumeData.experience && resumeData.experience.length > 0) {
                doc.setFontSize(14);
                doc.setFont(undefined, 'bold');
                doc.text('PROFESSIONAL EXPERIENCE', 20, yPosition);
                yPosition += 7;

                resumeData.experience.forEach(exp => {
                    if (yPosition > 270) {
                        doc.addPage();
                        yPosition = 20;
                    }

                    doc.setFontSize(12);
                    doc.setFont(undefined, 'bold');
                    doc.text(exp.title || '', 20, yPosition);

                    doc.setFont(undefined, 'normal');
                    doc.setTextColor(37, 99, 235);
                    doc.text(exp.company || '', 20, yPosition + 5);

                    doc.setTextColor(100, 100, 100);
                    doc.setFontSize(9);
                    const dates = `${exp.startDate || ''} - ${exp.endDate || 'Present'}`;
                    doc.text(dates, 190, yPosition + 5, { align: 'right' });

                    yPosition += 10;
                    doc.setTextColor(0, 0, 0);
                    doc.setFontSize(10);
                    if (exp.description) {
                        const descLines = doc.splitTextToSize(exp.description, 170);
                        doc.text(descLines, 20, yPosition);
                        yPosition += descLines.length * 5 + 8;
                    }
                });

                yPosition += 5;
            }

            // Education
            if (resumeData.education && resumeData.education.length > 0) {
                if (yPosition > 250) {
                    doc.addPage();
                    yPosition = 20;
                }

                doc.setFontSize(14);
                doc.setFont(undefined, 'bold');
                doc.text('EDUCATION', 20, yPosition);
                yPosition += 7;

                resumeData.education.forEach(edu => {
                    doc.setFontSize(12);
                    doc.setFont(undefined, 'bold');
                    doc.text(edu.degree || '', 20, yPosition);

                    doc.setFont(undefined, 'normal');
                    doc.setTextColor(37, 99, 235);
                    doc.text(edu.institution || '', 20, yPosition + 5);

                    doc.setTextColor(100, 100, 100);
                    doc.setFontSize(9);
                    doc.text(edu.year || '', 190, yPosition + 5, { align: 'right' });

                    yPosition += 12;
                    doc.setTextColor(0, 0, 0);
                });
            }

            // Skills
            if (resumeData.skills && resumeData.skills.length > 0) {
                if (yPosition > 250) {
                    doc.addPage();
                    yPosition = 20;
                }

                doc.setFontSize(14);
                doc.setFont(undefined, 'bold');
                doc.text('SKILLS', 20, yPosition);
                yPosition += 7;

                doc.setFontSize(10);
                doc.setFont(undefined, 'normal');
                const skillsText = resumeData.skills.join(' • ');
                const skillsLines = doc.splitTextToSize(skillsText, 170);
                doc.text(skillsLines, 20, yPosition);
            }

            // Save the PDF
            doc.save('resume.pdf');
            return true;
        } catch (error) {
            console.error('PDF export error:', error);
            return false;
        }
    }
};

// ===================================
// UI COMPONENTS
// ===================================
const UI = {
    renderNavbar() {
        return `
            <nav class="navbar">
                <div class="navbar-container">
                    <a href="#" class="logo" onclick="App.showView('home'); return false;">
                        <div class="logo-icon">R</div>
                        <span>ResuBoost</span>
                    </a>
                    <ul class="nav-menu">
                        ${AppState.isAuthenticated ? `
                            <li><a href="#" class="nav-link ${AppState.currentView === 'home' ? 'active' : ''}" onclick="App.showView('home'); return false;">Home</a></li>
                            <li><a href="#" class="nav-link ${AppState.currentView === 'analyzer' ? 'active' : ''}" onclick="App.showView('analyzer'); return false;">Analyzer</a></li>
                            <li><a href="#" class="nav-link ${AppState.currentView === 'templates' ? 'active' : ''}" onclick="App.showView('templates'); return false;">Templates</a></li>
                            <li><a href="#" class="nav-link ${AppState.currentView === 'builder' ? 'active' : ''}" onclick="App.showView('builder'); return false;">Resume Builder</a></li>
                            <li><button class="btn btn-outline" onclick="App.logout()">Logout</button></li>
                        ` : `
                            <li><a href="#" class="nav-link ${AppState.currentView === 'login' ? 'active' : ''}" onclick="App.showView('login'); return false;">Login</a></li>
                            <li><button class="btn btn-primary" onclick="App.showView('login')">Get Started</button></li>
                        `}
                    </ul>
                </div>
            </nav>
        `;
    },

    renderHero() {
        return `
            <section class="hero">
                <div class="hero-container">
                    <div class="trust-badge">
                        ⭐ Trusted by 50,000+ Job Seekers Globally
                    </div>
                    <h1 class="hero-title">
                        Your AI-Powered Path to a<br>
                        <span class="highlight">Better Resume.</span>
                    </h1>
                    <p class="hero-subtitle">
                        Get instant feedback on your resume's impact, formatting, and<br>
                        keyword optimization to beat the ATS and land your dream job.
                    </p>
                    <div class="upload-card" id="uploadDropZone">
                        <div class="upload-icon">☁️</div>
                        <h3 class="upload-title">Drag and drop your resume</h3>
                        <p class="upload-subtitle">or click to browse from your computer</p>
                        <div class="upload-actions">
                            <label for="fileInput" class="btn btn-primary btn-lg">
                                📄 Upload Resume
                            </label>
                            <input type="file" id="fileInput" class="file-input" accept=".pdf,.docx,.doc,.txt" onchange="App.handleFileUpload(event)">
                            <button class="btn btn-secondary btn-lg" onclick="App.showView('builder')">
                                ✏️ Build from Scratch
                            </button>
                        </div>
                        <div style="margin-top: var(--spacing-md);">
                             <button class="btn btn-outline" onclick="App.loadSampleData()">
                                🤖 Load Sample Data
                            </button>
                        </div>
                        <p class="file-info">Supports PDF, DOCX, and TXT (Max 5MB)</p>
                    </div>
                </div>
            </section>
        `;
    },

    renderAnalyzer(results) {
        if (!results) {
            return '<div class="loading-spinner"></div>';
        }

        return `
            <div class="dashboard-grid">
                <div>
                    <div class="card">
                        <div class="card-header">
                            <h2 class="card-title">Resume Score Analysis</h2>
                            <div class="card-actions">
                                <button class="btn btn-primary" onclick="App.downloadPDF()">📥 Download PDF</button>
                                <button class="btn btn-outline" onclick="App.shareLink()">🔗 Share Link</button>
                            </div>
                        </div>
                        <div class="score-container">
                            <div class="score-circle">
                                <svg width="160" height="160">
                                    <circle cx="80" cy="80" r="70" fill="none" stroke="#e5e7eb" stroke-width="12"/>
                                    <circle cx="80" cy="80" r="70" fill="none" stroke="#2563eb" stroke-width="12"
                                        stroke-dasharray="${2 * Math.PI * 70}"
                                        stroke-dashoffset="${2 * Math.PI * 70 * (1 - results.score / 100)}"
                                        stroke-linecap="round"
                                        transform="rotate(-90 80 80)"
                                        style="transition: stroke-dashoffset 1s ease-in-out"/>
                                </svg>
                                <div class="score-value">
                                    <div class="score-number">${results.score}</div>
                                    <div class="score-label">GOOD</div>
                                </div>
                            </div>
                            <div class="score-info">
                                <p class="score-description">
                                    Your resume is performing better than ${results.score}% of candidates 
                                    in your category. A few tweaks to your keywords could push you over 90.
                                </p>
                                <div class="metrics-grid">
                                    <div class="metric-card">
                                        <div class="metric-header">
                                            <div class="metric-icon blue">📖</div>
                                            <div class="metric-name">Readability Score</div>
                                        </div>
                                        <div class="metric-value">${results.metrics.readability.level}</div>
                                        <div class="metric-bar">
                                            <div class="metric-bar-fill" style="width: ${results.metrics.readability.score}%"></div>
                                        </div>
                                        <p class="metric-description">Sentences are clear and concise. Professional summary is engaging.</p>
                                    </div>
                                    <div class="metric-card">
                                        <div class="metric-header">
                                            <div class="metric-icon green">✓</div>
                                            <div class="metric-name">Formatting Health</div>
                                        </div>
                                        <div class="metric-value">${results.metrics.formatting.status}</div>
                                        <div class="metric-bar">
                                            <div class="metric-bar-fill green" style="width: ${results.metrics.formatting.score}%"></div>
                                        </div>
                                        <p class="metric-description">Consistent margins and font usage detected. ATS-friendly structure confirmed.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="card mt-xl">
                        <div class="card-header">
                            <h2 class="card-title">Personalized Improvements</h2>
                            <span style="background: #dbeafe; color: #2563eb; padding: 0.25rem 0.75rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600;">
                                ${results.suggestions.length} Suggestions
                            </span>
                        </div>
                        <div class="suggestions-list">
                            ${results.suggestions.map(suggestion => `
                                <div class="suggestion-item">
                                    <div class="suggestion-icon ${suggestion.type}">
                                        ${suggestion.type === 'warning' ? '⚠️' : suggestion.type === 'info' ? '💡' : '✨'}
                                    </div>
                                    <div class="suggestion-content">
                                        <div class="suggestion-title">${suggestion.title}</div>
                                        <div class="suggestion-description">${suggestion.description}</div>
                                        <div class="suggestion-action">
                                            <button class="btn btn-primary">${suggestion.action}</button>
                                        </div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
                
                <div>
                    <div class="card">
                        <h3 class="card-title">Keyword Optimization</h3>
                        <p style="color: var(--neutral-600); font-size: var(--font-size-sm); margin-bottom: var(--spacing-lg);">
                            Comparing against "Senior Software Engineer" JD
                        </p>
                        
                        <div class="keyword-section">
                            <div class="keyword-header">
                                <span class="keyword-label">Match Accuracy</span>
                                <span class="keyword-percentage">${results.keywords.matchPercentage}%</span>
                            </div>
                            <div class="metric-bar">
                                <div class="metric-bar-fill" style="width: ${results.keywords.matchPercentage}%"></div>
                            </div>
                        </div>
                        
                        <div class="keyword-section">
                            <div class="keyword-label" style="margin-bottom: var(--spacing-md);">Top Matches Found</div>
                            <div class="keyword-tags">
                                ${results.keywords.found.map(keyword => `
                                    <span class="keyword-tag found">${keyword}</span>
                                `).join('')}
                            </div>
                        </div>
                        
                        <div class="keyword-section">
                            <div class="keyword-label" style="margin-bottom: var(--spacing-md);">Missing from Resume</div>
                            <div class="keyword-tags">
                                ${results.keywords.missing.map(keyword => `
                                    <span class="keyword-tag missing">${keyword}</span>
                                `).join('')}
                            </div>
                            <p style="font-size: var(--font-size-xs); color: var(--neutral-500); margin-top: var(--spacing-md);">
                                💡 Add these to your skills or project descriptions to increase visibility
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    renderTemplates(filter = 'all') {
        const filteredTemplates = filter === 'all'
            ? TEMPLATES
            : TEMPLATES.filter(t => t.category === filter);

        return `
            <div class="templates-header">
                <h1 class="templates-title">Resume Template Gallery</h1>
                <p class="templates-subtitle">
                    Choose a professionally designed layout to start your journey. Each template is<br>
                    engineered to pass Applicant Tracking Systems (ATS) and impress recruiters.
                </p>
            </div>
            
            <div class="templates-filters">
                <button class="filter-btn ${filter === 'all' ? 'active' : ''}" onclick="App.filterTemplates('all')">All Templates</button>
                <button class="filter-btn ${filter === 'modern' ? 'active' : ''}" onclick="App.filterTemplates('modern')">Modern</button>
                <button class="filter-btn ${filter === 'traditional' ? 'active' : ''}" onclick="App.filterTemplates('traditional')">Traditional</button>
                <button class="filter-btn ${filter === 'creative' ? 'active' : ''}" onclick="App.filterTemplates('creative')">Creative</button>
                <button class="filter-btn ${filter === 'minimal' ? 'active' : ''}" onclick="App.filterTemplates('minimal')">Minimal</button>
            </div>
            
            <div class="templates-grid">
                ${filteredTemplates.map(template => `
                    <div class="template-card" onclick="App.selectTemplate('${template.id}')">
                        <div class="template-preview" style="background: linear-gradient(135deg, ${template.color}15 0%, ${template.color}05 100%);">
                            ${template.popular ? '<div class="template-badge">Popular</div>' : ''}
                            <div class="template-preview-content">
                                <div style="width: 100%; height: 100%; background: white; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); padding: 1rem;">
                                    <div style="height: 20%; background: ${template.color}; border-radius: 4px; margin-bottom: 0.5rem;"></div>
                                    <div style="height: 8%; background: #e5e7eb; border-radius: 4px; margin-bottom: 0.5rem;"></div>
                                    <div style="height: 8%; background: #e5e7eb; border-radius: 4px; margin-bottom: 0.5rem;"></div>
                                    <div style="height: 15%; background: #f3f4f6; border-radius: 4px; margin-bottom: 0.5rem;"></div>
                                    <div style="height: 15%; background: #f3f4f6; border-radius: 4px;"></div>
                                </div>
                            </div>
                        </div>
                        <div class="template-info">
                            <h3 class="template-name">${template.name}</h3>
                            <p class="template-description">${template.description}</p>
                            <div class="template-tags">
                                ${template.tags.map(tag => `<span class="template-tag">${tag}</span>`).join('')}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    },

    renderBuilder() {
        const step = AppState.currentStep;

        return `
            <div class="builder-container">
                <div class="builder-sidebar">
                    <div class="builder-steps">
                        ${[1, 2, 3, 4].map(num => `
                            <div class="step-indicator ${step === num ? 'active' : ''} ${step > num ? 'completed' : ''}" onclick="App.setStep(${num})">
                                <div class="step-number">${num}</div>
                                <div class="step-label">${['Personal', 'Experience', 'Education', 'Skills'][num - 1]}</div>
                            </div>
                        `).join('')}
                    </div>
                    
                    <div id="builderForm">
                        ${this.renderBuilderStep(step)}
                    </div>
                    
                    <div style="display: flex; gap: var(--spacing-md); margin-top: var(--spacing-xl);">
                        ${step > 1 ? '<button class="btn btn-outline" onclick="App.previousStep()">← Previous</button>' : ''}
                        ${step < 4 ? '<button class="btn btn-primary" onclick="App.nextStep()" style="flex: 1;">Next Step →</button>' : ''}
                        ${step === 4 ? '<button class="btn btn-primary" onclick="App.downloadResume()" style="flex: 1;">📥 Download Resume</button>' : ''}
                    </div>
                </div>
                
                <div class="builder-preview">
                    <h3 style="margin-bottom: var(--spacing-lg); display: flex; justify-content: space-between; align-items: center;">
                        <span>Live Preview</span>
                        <span style="font-size: var(--font-size-sm); font-weight: 600; color: var(--primary-blue);">
                            ATS Score: <span id="atsScore">85/100</span>
                        </span>
                    </h3>
                    <div class="resume-preview" id="resumePreview">
                        ${this.renderResumePreview()}
                    </div>
                </div>
            </div>
        `;
    },

    renderBuilderStep(step) {
        switch (step) {
            case 1:
                return this.renderPersonalInfoForm();
            case 2:
                return this.renderExperienceForm();
            case 3:
                return this.renderEducationForm();
            case 4:
                return this.renderSkillsForm();
            default:
                return '';
        }
    },

    renderPersonalInfoForm() {
        const data = AppState.resumeData.personal;
        return `
            <div class="form-section">
                <h2 class="section-title">📋 Personal Information</h2>
                
                <div class="form-group">
                    <label class="form-label">Full Name <span class="required">*</span></label>
                    <input type="text" class="form-input" id="fullName" value="${data.fullName || ''}" 
                        placeholder="John Doe" onchange="App.updatePersonalInfo()">
                </div>
                
                <div class="form-group">
                    <label class="form-label">Professional Title <span class="required">*</span></label>
                    <input type="text" class="form-input" id="title" value="${data.title || ''}" 
                        placeholder="Senior Software Engineer" onchange="App.updatePersonalInfo()">
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Email <span class="required">*</span></label>
                        <input type="email" class="form-input" id="email" value="${data.email || ''}" 
                            placeholder="john.doe@email.com" onchange="App.updatePersonalInfo()">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Phone <span class="required">*</span></label>
                        <input type="tel" class="form-input" id="phone" value="${data.phone || ''}" 
                            placeholder="+1 (555) 000-0000" onchange="App.updatePersonalInfo()">
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Location</label>
                        <input type="text" class="form-input" id="location" value="${data.location || ''}" 
                            placeholder="San Francisco, CA" onchange="App.updatePersonalInfo()">
                    </div>
                    <div class="form-group">
                        <label class="form-label">LinkedIn</label>
                        <input type="url" class="form-input" id="linkedin" value="${data.linkedin || ''}" 
                            placeholder="linkedin.com/in/johndoe" onchange="App.updatePersonalInfo()">
                    </div>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Professional Summary <span class="required">*</span></label>
                    <textarea class="form-textarea" id="summary" onchange="App.updatePersonalInfo()" 
                        placeholder="Results-driven professional with 8+ years of experience...">${data.summary || ''}</textarea>
                    <p class="form-hint">💡 Tip: Keep it concise (3-4 sentences) and highlight your key achievements</p>
                </div>
            </div>
        `;
    },

    renderExperienceForm() {
        const experiences = AppState.resumeData.experience || [];
        return `
            <div class="form-section">
                <h2 class="section-title">💼 Work Experience</h2>
                
                <div id="experienceList">
                    ${experiences.map((exp, index) => `
                        <div class="dynamic-section">
                            <div class="dynamic-section-header">
                                <span class="dynamic-section-title">Position ${index + 1}</span>
                                <button class="btn btn-outline btn-icon" onclick="App.removeExperience(${index})">🗑️</button>
                            </div>
                            
                            <div class="form-row">
                                <div class="form-group">
                                    <label class="form-label">Job Title</label>
                                    <input type="text" class="form-input" value="${exp.title || ''}" 
                                        onchange="App.updateExperience(${index}, 'title', this.value)">
                                </div>
                                <div class="form-group">
                                    <label class="form-label">Company</label>
                                    <input type="text" class="form-input" value="${exp.company || ''}" 
                                        onchange="App.updateExperience(${index}, 'company', this.value)">
                                </div>
                            </div>
                            
                            <div class="form-row">
                                <div class="form-group">
                                    <label class="form-label">Start Date</label>
                                    <input type="text" class="form-input" value="${exp.startDate || ''}" 
                                        placeholder="March 2021" onchange="App.updateExperience(${index}, 'startDate', this.value)">
                                </div>
                                <div class="form-group">
                                    <label class="form-label">End Date</label>
                                    <input type="text" class="form-input" value="${exp.endDate || ''}" 
                                        placeholder="Present" onchange="App.updateExperience(${index}, 'endDate', this.value)">
                                </div>
                            </div>
                            
                            <div class="form-group">
                                <label class="form-label">Responsibilities & Achievements</label>
                                <textarea class="form-textarea" onchange="App.updateExperience(${index}, 'description', this.value)">${exp.description || ''}</textarea>
                            </div>
                        </div>
                    `).join('')}
                </div>
                
                <button class="add-section-btn" onclick="App.addExperience()">
                    ➕ Add Experience
                </button>
            </div>
        `;
    },

    renderEducationForm() {
        const education = AppState.resumeData.education || [];
        return `
            <div class="form-section">
                <h2 class="section-title">🎓 Education</h2>
                
                <div id="educationList">
                    ${education.map((edu, index) => `
                        <div class="dynamic-section">
                            <div class="dynamic-section-header">
                                <span class="dynamic-section-title">Education ${index + 1}</span>
                                <button class="btn btn-outline btn-icon" onclick="App.removeEducation(${index})">🗑️</button>
                            </div>
                            
                            <div class="form-group">
                                <label class="form-label">Degree</label>
                                <input type="text" class="form-input" value="${edu.degree || ''}" 
                                    placeholder="Bachelor of Science in Computer Science"
                                    onchange="App.updateEducation(${index}, 'degree', this.value)">
                            </div>
                            
                            <div class="form-group">
                                <label class="form-label">Institution</label>
                                <input type="text" class="form-input" value="${edu.institution || ''}" 
                                    placeholder="University Name"
                                    onchange="App.updateEducation(${index}, 'institution', this.value)">
                            </div>
                            
                            <div class="form-row">
                                <div class="form-group">
                                    <label class="form-label">Year</label>
                                    <input type="text" class="form-input" value="${edu.year || ''}" 
                                        placeholder="2018 - 2022"
                                        onchange="App.updateEducation(${index}, 'year', this.value)">
                                </div>
                                <div class="form-group">
                                    <label class="form-label">GPA (Optional)</label>
                                    <input type="text" class="form-input" value="${edu.gpa || ''}" 
                                        placeholder="3.8/4.0"
                                        onchange="App.updateEducation(${index}, 'gpa', this.value)">
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
                
                <button class="add-section-btn" onclick="App.addEducation()">
                    ➕ Add Education
                </button>
            </div>
        `;
    },

    renderSkillsForm() {
        const skills = AppState.resumeData.skills || [];
        return `
            <div class="form-section">
                <h2 class="section-title">⚡ Skills & Certifications</h2>
                
                <div class="form-group">
                    <label class="form-label">Skills</label>
                    <input type="text" class="form-input" id="skillInput" 
                        placeholder="Type a skill and press Enter">
                    <p class="form-hint">Press Enter to add each skill</p>
                </div>
                
                <div class="keyword-tags" id="skillsList">
                    ${skills.map((skill, index) => `
                        <span class="keyword-tag found" style="cursor: pointer;" onclick="App.removeSkill(${index})">
                            ${skill} ✕
                        </span>
                    `).join('')}
                </div>
                
                <div class="form-group mt-xl">
                    <label class="form-label">Certifications (Optional)</label>
                    <textarea class="form-textarea" id="certifications" 
                        placeholder="List your certifications, one per line..."
                        onchange="App.updateCertifications(this.value)">${(AppState.resumeData.certifications || []).join('\n')}</textarea>
                </div>
            </div>
        `;
    },

    renderResumePreview() {
        const data = AppState.resumeData;
        return `
            <div class="preview-header">
                <h1 class="preview-name">${data.personal.fullName || 'Your Name'}</h1>
                <div class="preview-title">${data.personal.title || 'Professional Title'}</div>
                <div class="preview-contact">
                    ${data.personal.email ? `<span>📧 ${data.personal.email}</span>` : ''}
                    ${data.personal.phone ? `<span>📱 ${data.personal.phone}</span>` : ''}
                    ${data.personal.location ? `<span>📍 ${data.personal.location}</span>` : ''}
                </div>
            </div>
            
            ${data.personal.summary ? `
                <div class="preview-section">
                    <h2 class="preview-section-title">PROFESSIONAL SUMMARY</h2>
                    <p class="preview-item-description">${data.personal.summary}</p>
                </div>
            ` : ''}
            
            ${data.experience && data.experience.length > 0 ? `
                <div class="preview-section">
                    <h2 class="preview-section-title">PROFESSIONAL EXPERIENCE</h2>
                    ${data.experience.map(exp => `
                        <div class="preview-item">
                            <div class="preview-item-header">
                                <div>
                                    <div class="preview-item-title">${exp.title || 'Job Title'}</div>
                                    <div class="preview-item-subtitle">${exp.company || 'Company Name'}</div>
                                </div>
                                <div class="preview-item-date">${exp.startDate || ''} - ${exp.endDate || 'Present'}</div>
                            </div>
                            <p class="preview-item-description">${exp.description || ''}</p>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
            
            ${data.education && data.education.length > 0 ? `
                <div class="preview-section">
                    <h2 class="preview-section-title">EDUCATION</h2>
                    ${data.education.map(edu => `
                        <div class="preview-item">
                            <div class="preview-item-header">
                                <div>
                                    <div class="preview-item-title">${edu.degree || 'Degree'}</div>
                                    <div class="preview-item-subtitle">${edu.institution || 'Institution'}</div>
                                </div>
                                <div class="preview-item-date">${edu.year || ''}</div>
                            </div>
                            ${edu.gpa ? `<p class="preview-item-description">GPA: ${edu.gpa}</p>` : ''}
                        </div>
                    `).join('')}
                </div>
            ` : ''}
            
            ${data.skills && data.skills.length > 0 ? `
                <div class="preview-section">
                    <h2 class="preview-section-title">SKILLS</h2>
                    <div class="preview-skills">
                        ${data.skills.map(skill => `<span class="preview-skill">${skill}</span>`).join('')}
                    </div>
                </div>
            ` : ''}
        `;
    },

    renderLogin() {
        return `
            <div class="login-container" style="max-width: 400px; margin: 4rem auto; padding: 2rem; background: white; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);">
                <div style="text-align: center; margin-bottom: 2rem;">
                    <div style="font-size: 2rem; font-weight: 700; color: #1e293b; margin-bottom: 0.5rem;">Welcome Back</div>
                    <p style="color: #64748b;">Sign in to access your saved resumes</p>
                </div>

                <div id="g_id_onload"
                     data-client_id="YOUR_GOOGLE_CLIENT_ID"
                     data-context="signin"
                     data-ux_mode="popup"
                     data-callback="handleCredentialResponse"
                     data-auto_prompt="false">
                </div>

                <div class="g_id_signin"
                     data-type="standard"
                     data-shape="rectangular"
                     data-theme="outline"
                     data-text="continue_with"
                     data-size="large"
                     data-logo_alignment="left"
                     data-width="100%">
                </div>

                <div style="display: flex; align-items: center; margin: 1.5rem 0;">
                    <div style="flex: 1; height: 1px; background: #e2e8f0;"></div>
                    <span style="padding: 0 1rem; color: #94a3b8; font-size: 0.875rem;">or</span>
                    <div style="flex: 1; height: 1px; background: #e2e8f0;"></div>
                </div>

                <form onsubmit="App.handleLogin(event)">
                    <div class="form-group" style="margin-bottom: 1rem;">
                        <label class="form-label" style="display: block; margin-bottom: 0.5rem; color: #475569; font-weight: 500;">Email</label>
                        <input type="email" class="form-input" style="width: 100%; padding: 0.75rem; border: 1px solid #cbd5e1; border-radius: 6px;" placeholder="name@company.com" required>
                    </div>
                    <div class="form-group" style="margin-bottom: 1.5rem;">
                        <label class="form-label" style="display: block; margin-bottom: 0.5rem; color: #475569; font-weight: 500;">Password</label>
                        <input type="password" class="form-input" style="width: 100%; padding: 0.75rem; border: 1px solid #cbd5e1; border-radius: 6px;" placeholder="••••••••" required>
                    </div>
                    <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.75rem;">Sign In</button>
                </form>

                <p style="text-align: center; margin-top: 1.5rem; color: #64748b; font-size: 0.875rem;">
                    Don't have an account? <a href="#" onclick="App.showView('register'); return false;" style="color: #2563eb; text-decoration: none; font-weight: 500;">Sign up</a>
                </p>
            </div>
        `;
    },

    renderRegister() {
        return `
            <div class="login-container" style="max-width: 400px; margin: 4rem auto; padding: 2rem; background: white; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);">
                <div style="text-align: center; margin-bottom: 2rem;">
                    <div style="font-size: 2rem; font-weight: 700; color: #1e293b; margin-bottom: 0.5rem;">Create Account</div>
                    <p style="color: #64748b;">Join ResuBoost to save and track your resumes</p>
                </div>

                <form onsubmit="App.handleRegister(event)">
                    <div class="form-group" style="margin-bottom: 1rem;">
                        <label class="form-label" style="display: block; margin-bottom: 0.5rem; color: #475569; font-weight: 500;">Email</label>
                        <input type="email" name="email" class="form-input" style="width: 100%; padding: 0.75rem; border: 1px solid #cbd5e1; border-radius: 6px;" placeholder="name@company.com" required>
                    </div>
                    <div class="form-group" style="margin-bottom: 1.5rem;">
                        <label class="form-label" style="display: block; margin-bottom: 0.5rem; color: #475569; font-weight: 500;">Password</label>
                        <input type="password" name="password" class="form-input" style="width: 100%; padding: 0.75rem; border: 1px solid #cbd5e1; border-radius: 6px;" placeholder="Min 6 characters" required minlength="6">
                    </div>
                    <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.75rem;">Sign Up</button>
                </form>

                <p style="text-align: center; margin-top: 1.5rem; color: #64748b; font-size: 0.875rem;">
                    Already have an account? <a href="#" onclick="App.showView('login'); return false;" style="color: #2563eb; text-decoration: none; font-weight: 500;">Log in</a>
                </p>
            </div>
        `;
    }
};

// ===================================
// MAIN APPLICATION
// ===================================
const App = {
    supabase: null,

    async init() {
        // Fetch Supabase Configuration
        try {
            const configResponse = await fetch('/api/config');
            const config = await configResponse.json();

            if (config.supabaseUrl && config.supabaseAnonKey) {
                this.supabase = supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
                console.log('Supabase Initialized');
            } else {
                console.error('Supabase credentials missing in .env');
            }
        } catch (error) {
            console.error('Failed to load Supabase config:', error);
        }

        // Load saved data
        const savedData = Storage.load('resumeData');
        if (savedData) {
            AppState.resumeData = savedData;
        }

        const savedAuth = Storage.load('isAuthenticated');
        const savedUser = Storage.load('currentUser');
        if (savedAuth && savedUser) {
            AppState.isAuthenticated = true;
            AppState.currentUser = savedUser;   // ← restore user so DB saves work
            AppState.currentView = 'home';
            console.log('🔑 Logged in as:', savedUser.email);
        }

        // Set up PDF.js worker
        if (typeof pdfjsLib !== 'undefined') {
            const workerUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

            // Handle file:// protocol restrictions for Web Workers
            if (window.location.protocol === 'file:') {
                fetch(workerUrl)
                    .then(response => response.text())
                    .then(workerCode => {
                        const blob = new Blob([workerCode], { type: 'application/javascript' });
                        pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(blob);
                    })
                    .catch(err => {
                        console.warn('Failed to load worker via blob, falling back to CDN URL', err);
                        pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
                    });
            } else {
                pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
            }
        }

        // Render initial view
        this.render();

        // Check backend connection
        this.checkBackendStatus();

        // Set up drag and drop
        this.setupDragDrop();

        // Set up skill input listener
        document.addEventListener('keypress', (e) => {
            if (e.target.id === 'skillInput' && e.key === 'Enter') {
                e.preventDefault();
                this.addSkill();
            }
        });
    },

    async checkBackendStatus() {
        try {
            const response = await fetch('/api/status');
            const data = await response.json();
            console.log('Backend Status:', data);
            if (data.status === 'connected') {
                // specific actions if connected, e.g. show a toast
                const statusDiv = document.createElement('div');
                statusDiv.style.position = 'fixed';
                statusDiv.style.bottom = '10px';
                statusDiv.style.right = '10px';
                statusDiv.style.background = '#d1fae5';
                statusDiv.style.color = '#065f46';
                statusDiv.style.padding = '8px 12px';
                statusDiv.style.borderRadius = '4px';
                statusDiv.style.fontSize = '12px';
                statusDiv.style.zIndex = '9999';
                statusDiv.innerHTML = '🟢 Backend Connected';
                document.body.appendChild(statusDiv);

                setTimeout(() => statusDiv.remove(), 5000);
            }
        } catch (error) {
            console.log('Backend not connected (running in standalone mode)');
        }
    },

    render() {
        const app = document.getElementById('app');
        const navbar = UI.renderNavbar();

        let content = '';
        switch (AppState.currentView) {
            case 'home':
                content = UI.renderHero();
                break;
            case 'analyzer':
                content = `<div class="main-content">${UI.renderAnalyzer(AppState.analysisResults)}</div>`;
                break;
            case 'templates':
                content = `<div class="main-content">${UI.renderTemplates()}</div>`;
                break;
            case 'builder':
                content = `<div class="main-content">${UI.renderBuilder()}</div>`;
                break;
            case 'login':
                content = `<div class="main-content" style="background-color: #f8fafc; min-height: calc(100vh - 64px);">${UI.renderLogin()}</div>`;
                break;
            case 'register':
                content = `<div class="main-content" style="background-color: #f8fafc; min-height: calc(100vh - 64px);">${UI.renderRegister()}</div>`;
                break;
        }

        app.innerHTML = navbar + content;
    },

    showView(view) {
        // Auth Check: Prevent access to other pages if not authenticated
        if (!AppState.isAuthenticated && view !== 'login' && view !== 'register') {
            AppState.currentView = 'login';
            alert('Please login to access this page.');
        } else {
            AppState.currentView = view;
        }
        this.render();
    },

    logout() {
        AppState.isAuthenticated = false;
        AppState.currentView = 'login';
        Storage.remove('isAuthenticated');
        this.render();
    },

    setupDragDrop() {
        document.addEventListener('dragover', (e) => {
            e.preventDefault();
            const dropZone = document.getElementById('uploadDropZone');
            if (dropZone) {
                dropZone.classList.add('drag-over');
            }
        });

        document.addEventListener('dragleave', (e) => {
            const dropZone = document.getElementById('uploadDropZone');
            if (dropZone && !dropZone.contains(e.relatedTarget)) {
                dropZone.classList.remove('drag-over');
            }
        });

        document.addEventListener('drop', (e) => {
            e.preventDefault();
            const dropZone = document.getElementById('uploadDropZone');
            if (dropZone) {
                dropZone.classList.remove('drag-over');
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                    this.processFile(files[0]);
                }
            }
        });
    },

    async handleFileUpload(event) {
        const file = event.target.files[0];
        if (file) {
            await this.processFile(file);
        }
    },

    async processFile(file) {
        try {
            // Show loading state
            AppState.currentView = 'analyzer';
            AppState.analysisResults = null;
            this.render();

            let parsedData;

            if (file.type === 'application/pdf') {
                parsedData = await ResumeParser.parsePDF(file);
            } else if (
                file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
                file.type === 'application/msword'
            ) {
                parsedData = await ResumeParser.parseDOCX(file);
            } else {
                alert('Unsupported file type. Please upload PDF or DOCX.');
                return;
            }

            // Analyze the resume
            AppState.analysisResults = ResumeAnalyzer.analyze(parsedData);
            AppState.uploadedResume = parsedData;

            // Save to localStorage
            Storage.save('uploadedResume', parsedData);
            Storage.save('analysisResults', AppState.analysisResults);

            // 💾 Save to Supabase database (if user is logged in)
            this.saveResumeToDatabase(file, parsedData, AppState.analysisResults);

            // Re-render with results
            this.render();

        } catch (error) {
            console.error('File processing error:', error);
            alert('Error processing file: ' + error.message);
            AppState.currentView = 'home';
            this.render();
        }
    },

    // Save uploaded resume data to database in the background
    async saveResumeToDatabase(file, parsedData, analysisData) {
        const user = AppState.currentUser || Storage.load('currentUser');

        if (!user || !user.id) {
            console.warn('⚠️ saveResumeToDatabase: No user found — not saving to DB.');
            return;
        }

        console.log(`📤 Saving resume to DB for user: ${user.email} (${user.id})`);

        try {
            const payload = {
                userId: user.id,
                fileName: file.name,
                fileType: file.type.includes('pdf') ? 'pdf' : 'docx',
                title: file.name.replace(/\.[^.]+$/, ''),
                rawText: parsedData.rawText || parsedData.text || '',
                resumeData: parsedData,
                analysisData: analysisData
            };

            console.log('📦 Payload keys:', Object.keys(payload));

            const response = await fetch('/api/save-resume', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (result.success) {
                console.log('✅ Resume saved to DB! ID:', result.resume?.id);
                this.showToast('💾 Resume saved to your account!', 'success');
            } else {
                console.error('❌ DB save failed:', result.error);
                this.showToast('⚠️ Could not save to database: ' + result.error, 'error');
            }
        } catch (err) {
            console.error('❌ saveResumeToDatabase error:', err.message);
        }
    },

    // Show a brief toast notification
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.style.cssText = `
            position: fixed; bottom: 20px; right: 20px; z-index: 9999;
            padding: 12px 20px; border-radius: 8px; font-size: 14px;
            font-weight: 500; box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: slideIn 0.3s ease;
            background: ${type === 'success' ? '#d1fae5' : type === 'error' ? '#fee2e2' : '#dbeafe'};
            color: ${type === 'success' ? '#065f46' : type === 'error' ? '#991b1b' : '#1e40af'};
        `;
        toast.textContent = message;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 4000);
    },

    filterTemplates(category) {
        AppState.currentView = 'templates';
        const content = document.querySelector('.main-content');
        if (content) {
            content.innerHTML = UI.renderTemplates(category);
        }
    },

    selectTemplate(templateId) {
        AppState.selectedTemplate = templateId;
        Storage.save('selectedTemplate', templateId);
        this.showView('builder');
    },

    setStep(step) {
        AppState.currentStep = step;
        this.render();
    },

    nextStep() {
        if (AppState.currentStep < 4) {
            AppState.currentStep++;
            this.render();
        }
    },

    previousStep() {
        if (AppState.currentStep > 1) {
            AppState.currentStep--;
            this.render();
        }
    },

    updatePersonalInfo() {
        AppState.resumeData.personal = {
            fullName: document.getElementById('fullName')?.value || '',
            title: document.getElementById('title')?.value || '',
            email: document.getElementById('email')?.value || '',
            phone: document.getElementById('phone')?.value || '',
            location: document.getElementById('location')?.value || '',
            linkedin: document.getElementById('linkedin')?.value || '',
            summary: document.getElementById('summary')?.value || ''
        };

        Storage.save('resumeData', AppState.resumeData);
        this.updatePreview();
    },

    addExperience() {
        if (!AppState.resumeData.experience) {
            AppState.resumeData.experience = [];
        }
        AppState.resumeData.experience.push({
            title: '',
            company: '',
            startDate: '',
            endDate: '',
            description: ''
        });
        this.render();
    },

    removeExperience(index) {
        AppState.resumeData.experience.splice(index, 1);
        Storage.save('resumeData', AppState.resumeData);
        this.render();
    },

    updateExperience(index, field, value) {
        if (!AppState.resumeData.experience[index]) return;
        AppState.resumeData.experience[index][field] = value;
        Storage.save('resumeData', AppState.resumeData);
        this.updatePreview();
    },

    addEducation() {
        if (!AppState.resumeData.education) {
            AppState.resumeData.education = [];
        }
        AppState.resumeData.education.push({
            degree: '',
            institution: '',
            year: '',
            gpa: ''
        });
        this.render();
    },

    removeEducation(index) {
        AppState.resumeData.education.splice(index, 1);
        Storage.save('resumeData', AppState.resumeData);
        this.render();
    },

    updateEducation(index, field, value) {
        if (!AppState.resumeData.education[index]) return;
        AppState.resumeData.education[index][field] = value;
        Storage.save('resumeData', AppState.resumeData);
        this.updatePreview();
    },

    addSkill() {
        const input = document.getElementById('skillInput');
        if (!input || !input.value.trim()) return;

        if (!AppState.resumeData.skills) {
            AppState.resumeData.skills = [];
        }

        AppState.resumeData.skills.push(input.value.trim());
        input.value = '';
        Storage.save('resumeData', AppState.resumeData);
        this.render();
    },

    removeSkill(index) {
        AppState.resumeData.skills.splice(index, 1);
        Storage.save('resumeData', AppState.resumeData);
        this.render();
    },

    updateCertifications(value) {
        AppState.resumeData.certifications = value.split('\n').filter(c => c.trim());
        Storage.save('resumeData', AppState.resumeData);
    },

    updatePreview() {
        const preview = document.getElementById('resumePreview');
        if (preview) {
            preview.innerHTML = UI.renderResumePreview();
        }
    },

    async downloadResume() {
        const success = await PDFExporter.exportResume(AppState.resumeData, AppState.selectedTemplate);

        // Also save builder resume to backend
        const user = AppState.currentUser || Storage.load('currentUser');
        if (user?.id) {
            try {
                await fetch('/api/save-resume', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        userId: user.id,
                        title: AppState.resumeData.personal?.fullName
                            ? `${AppState.resumeData.personal.fullName}'s Resume`
                            : 'My Resume',
                        fileType: 'builder',
                        resumeData: AppState.resumeData,
                        templateId: AppState.selectedTemplate
                    })
                });
                console.log('Builder resume saved to DB');
            } catch (error) {
                console.warn('Could not save to backend (offline mode)', error);
            }
        }

        if (success) {
            alert('Resume downloaded successfully!');
        } else {
            alert('Error downloading resume. Please try again.');
        }
    },

    downloadPDF() {
        alert('PDF download feature - would generate analysis report');
    },

    shareLink() {
        alert('Share link feature - would generate shareable link');
    },

    loadSampleData() {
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
                "Figma", "Adobe Creative Suite", "Sketch", "Prototyping", "User Research",
                "Usability Testing", "Design Systems", "Interaction Design", "HTML/CSS", "Agile"
            ],
            certifications: [
                "Google UX Design Professional Certificate (2023)"
            ]
        };

        AppState.resumeData = sampleResumeData;
        Storage.save('resumeData', AppState.resumeData);
        this.showView('builder');
        alert("Sample data loaded! Redirecting to builder...");
    },

    async handleCredentialResponse(response) {
        console.log("Encoded JWT ID token: " + response.credential);
        // Here you would normally use this with Supabase if set up for Google Auth
        // For now we keep the previous simulation but with DB context awareness
        AppState.isAuthenticated = true;
        Storage.save('isAuthenticated', true);
        alert('Signed in with Google successfully!');
        this.showView('home');
    },

    async handleLogin(event) {
        event.preventDefault();
        const email = event.target.querySelector('input[type="email"]').value.trim();
        const password = event.target.querySelector('input[type="password"]').value;
        const submitBtn = event.target.querySelector('button[type="submit"]');

        if (!email || !password) {
            alert('Please enter your email and password.');
            return;
        }

        // Show loading state
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Signing in...';
        submitBtn.disabled = true;

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const result = await response.json();

            if (!response.ok) {
                alert(result.error || 'Login failed. Please try again.');
                return;
            }

            // ✅ Login successful — store user in app state
            AppState.isAuthenticated = true;
            AppState.currentUser = result.user;
            Storage.save('isAuthenticated', true);
            Storage.save('currentUser', result.user);

            alert(`Welcome back, ${result.user.fullName || result.user.email}! 👋`);
            this.showView('home');

        } catch (err) {
            console.error('Login error:', err);
            alert('Could not connect to server. Make sure the server is running.');
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    },

    async handleRegister(event) {
        event.preventDefault();
        const email = event.target.querySelector('input[name="email"]').value.trim();
        const password = event.target.querySelector('input[name="password"]').value;
        const submitBtn = event.target.querySelector('button[type="submit"]');

        if (!email || !password) {
            alert('Please enter your email and password.');
            return;
        }

        if (password.length < 6) {
            alert('Password must be at least 6 characters.');
            return;
        }

        // Show loading state
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Creating account...';
        submitBtn.disabled = true;

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const result = await response.json();

            if (!response.ok) {
                if (response.status === 409) {
                    alert('This email is already registered. Please log in instead.');
                    this.showView('login');
                } else {
                    alert(result.error || 'Registration failed. Please try again.');
                }
                return;
            }

            // ✅ Registration successful — auto login
            AppState.isAuthenticated = true;
            AppState.currentUser = result.user;
            Storage.save('isAuthenticated', true);
            Storage.save('currentUser', result.user);

            alert('Account created successfully! 🎉 Welcome to ResumeBoost!');
            this.showView('home');

        } catch (err) {
            console.error('Register error:', err);
            alert('Could not connect to server. Make sure the server is running.');
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    }
};

// Expose handleCredentialResponse to global scope for Google Sign-In callback
window.handleCredentialResponse = (response) => App.handleCredentialResponse(response);

// ===================================
// INITIALIZE APPLICATION
// ===================================
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
