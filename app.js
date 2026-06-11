// ===== Brand Strategy Builder - Main Application =====

const VENICE_API_BASE = 'https://api.venice.ai/api/v1';

// ===== State =====
let state = {
    apiKey: localStorage.getItem('venice_api_key') || '',
    selectedModel: localStorage.getItem('venice_model') || '',
    models: [],
    currentStep: 1,
    totalSteps: 6,
    brandData: {},
    generatedGuidelines: ''
};

// ===== Initialization =====
document.addEventListener('DOMContentLoaded', () => {
    loadSavedSettings();
    updateUI();
});

function loadSavedSettings() {
    state.apiKey = localStorage.getItem('venice_api_key') || '';
    state.selectedModel = localStorage.getItem('venice_model') || '';
    
    if (state.apiKey) {
        document.getElementById('apiKey').value = state.apiKey;
        loadModels();
    }
}

function updateUI() {
    const modelBadge = document.getElementById('modelBadge');
    const statusEl = document.getElementById('connectionStatus');
    
    if (state.selectedModel) {
        modelBadge.textContent = `🤖 ${state.selectedModel}`;
    } else {
        modelBadge.textContent = '⚠️ No model selected';
    }
    
    if (state.apiKey && state.selectedModel) {
        statusEl.className = 'status-badge status-connected';
        statusEl.textContent = '✓ Connected';
    } else {
        statusEl.className = 'status-badge status-disconnected';
        statusEl.textContent = '✗ Not connected';
    }
}

// ===== Settings Modal =====
function openSettings() {
    document.getElementById('settingsModal').classList.add('active');
    if (state.apiKey) {
        document.getElementById('apiKey').value = state.apiKey;
    }
}

function closeSettings() {
    document.getElementById('settingsModal').classList.remove('active');
}

function toggleApiKeyVisibility() {
    const input = document.getElementById('apiKey');
    input.type = input.type === 'password' ? 'text' : 'password';
}

function saveSettings() {
    state.apiKey = document.getElementById('apiKey').value.trim();
    localStorage.setItem('venice_api_key', state.apiKey);
    updateUI();
    closeSettings();
    
    if (state.apiKey && state.models.length === 0) {
        loadModels();
    }
}

// ===== Models =====
async function loadModels() {
    const select = document.getElementById('modelSelect');
    
    if (!state.apiKey) {
        select.innerHTML = '<option value="">Enter API key first</option>';
        return;
    }
    
    select.innerHTML = '<option value="">Loading...</option>';
    
    try {
        const response = await fetch(`${VENICE_API_BASE}/models?type=text`, {
            headers: {
                'Authorization': `Bearer ${state.apiKey}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`API Error: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        state.models = data.data || [];
        
        // Filter out offline and beta models
        const availableModels = state.models.filter(m => 
            !m.model_spec?.offline && !m.model_spec?.beta
        );
        
        if (availableModels.length === 0) {
            select.innerHTML = '<option value="">No models available</option>';
            return;
        }
        
        // Sort by name
        availableModels.sort((a, b) => {
            const nameA = a.model_spec?.name || a.id;
            const nameB = b.model_spec?.name || b.id;
            return nameA.localeCompare(nameB);
        });
        
        select.innerHTML = availableModels.map(model => {
            const name = model.model_spec?.name || model.id;
            const desc = model.model_spec?.description || '';
            const contextTokens = model.model_spec?.availableContextTokens || 0;
            return `<option value="${model.id}" ${model.id === state.selectedModel ? 'selected' : ''}>${name} (${formatTokens(contextTokens)} ctx)</option>`;
        }).join('');
        
        // Auto-select first if none selected
        if (!state.selectedModel && availableModels.length > 0) {
            state.selectedModel = availableModels[0].id;
            localStorage.setItem('venice_model', state.selectedModel);
        }
        
        updateUI();
        
    } catch (error) {
        console.error('Failed to load models:', error);
        select.innerHTML = `<option value="">Error: ${error.message}</option>`;
    }
}

function formatTokens(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
    return num.toString();
}

// Model selection change handler
document.getElementById('modelSelect')?.addEventListener('change', (e) => {
    state.selectedModel = e.target.value;
    localStorage.setItem('venice_model', state.selectedModel);
    updateUI();
});

// ===== Step Navigation =====
function goToStep(step) {
    if (step < 1 || step > state.totalSteps) return;
    
    // Validate before moving forward
    if (step > state.currentStep) {
        if (!validateStep(state.currentStep)) return;
    }
    
    // Save current step data
    saveStepData(state.currentStep);
    
    // Update UI
    document.querySelectorAll('.step-content').forEach(el => el.classList.remove('active'));
    document.getElementById(`step${step}`).classList.add('active');
    
    document.querySelectorAll('.progress-steps .step').forEach(el => {
        const stepNum = parseInt(el.dataset.step);
        el.classList.remove('active', 'completed');
        if (stepNum < step) el.classList.add('completed');
        if (stepNum === step) el.classList.add('active');
    });
    
    // Update progress bar
    const progress = ((step - 1) / (state.totalSteps - 1)) * 100;
    document.getElementById('progressFill').style.width = `${progress}%`;
    
    state.currentStep = step;
}

function nextStep(current) {
    if (!validateStep(current)) return;
    saveStepData(current);
    goToStep(current + 1);
}

function prevStep(current) {
    goToStep(current - 1);
}

// ===== Validation =====
function validateStep(step) {
    switch (step) {
        case 1:
            const brandName = document.getElementById('brandName').value.trim();
            const industry = document.getElementById('industry').value.trim();
            const description = document.getElementById('brandDescription').value.trim();
            if (!brandName || !industry || !description) {
                showError('Please fill in Brand Name, Industry, and Description');
                return false;
            }
            return true;
            
        case 2:
            const audience = document.getElementById('targetAudience').value.trim();
            const value = document.getElementById('uniqueValue').value.trim();
            if (!audience || !value) {
                showError('Please fill in Target Audience and Unique Value Proposition');
                return false;
            }
            return true;
            
        case 3:
            const archetype = document.querySelector('input[name="archetype"]:checked');
            if (!archetype) {
                showError('Please select a Brand Archetype');
                return false;
            }
            return true;
            
        case 4:
            return true; // Visual identity is optional
            
        default:
            return true;
    }
}

function showError(message) {
    // Create a toast notification
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: var(--error);
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        font-size: 0.9rem;
        z-index: 9999;
        animation: slideUp 0.3s ease;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ===== Save Step Data =====
function saveStepData(step) {
    switch (step) {
        case 1:
            state.brandData.brandName = document.getElementById('brandName').value.trim();
            state.brandData.industry = document.getElementById('industry').value.trim();
            state.brandData.description = document.getElementById('brandDescription').value.trim();
            state.brandData.existingAssets = document.getElementById('existingAssets').value;
            state.brandData.challenges = document.getElementById('currentChallenges').value.trim();
            break;
            
        case 2:
            state.brandData.targetAudience = document.getElementById('targetAudience').value.trim();
            state.brandData.competitors = document.getElementById('competitors').value.trim();
            state.brandData.uniqueValue = document.getElementById('uniqueValue').value.trim();
            state.brandData.brandPromise = document.getElementById('brandPromise').value.trim();
            state.brandData.pricePosition = document.getElementById('pricePosition').value;
            break;
            
        case 3:
            const archetype = document.querySelector('input[name="archetype"]:checked');
            state.brandData.archetype = archetype ? archetype.value : '';
            state.brandData.voiceFormal = document.getElementById('voiceFormal').value;
            state.brandData.voiceSerious = document.getElementById('voiceSerious').value;
            state.brandData.voiceTechnical = document.getElementById('voiceTechnical').value;
            state.brandData.voiceLuxurious = document.getElementById('voiceLuxurious').value;
            state.brandData.brandValues = document.getElementById('brandValues').value.trim();
            state.brandData.brandMission = document.getElementById('brandMission').value.trim();
            break;
            
        case 4:
            state.brandData.colorPreferences = document.getElementById('colorPreferences').value.trim();
            state.brandData.styleKeywords = document.getElementById('styleKeywords').value.trim();
            state.brandData.designInspiration = document.getElementById('designInspiration').value.trim();
            state.brandData.logoStyle = document.getElementById('logoStyle').value;
            state.brandData.typographyPreference = document.getElementById('typographyPreference').value;
            break;
    }
}

// ===== AI Strategy Generation =====
async function generateStrategy() {
    if (!state.apiKey) {
        showError('Please set your Venice API key in Settings');
        openSettings();
        return;
    }
    
    if (!state.selectedModel) {
        showError('Please select an AI model in Settings');
        openSettings();
        return;
    }
    
    // Move to step 5
    goToStep(5);
    
    // Show loading
    document.getElementById('loadingState').style.display = 'flex';
    document.getElementById('guidelinesContent').style.display = 'none';
    document.getElementById('step5Actions').style.display = 'none';
    
    // Build the prompt
    const prompt = buildStrategyPrompt();
    
    try {
        const response = await fetch(`${VENICE_API_BASE}/chat/completions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${state.apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: state.selectedModel,
                messages: [
                    {
                        role: 'system',
                        content: `You are an expert brand strategist and creative director with 20+ years of experience building world-class brands. You've worked with startups, Fortune 500 companies, and everything in between.

Your task is to create a comprehensive, actionable brand strategy document based on the client's input. Be specific, practical, and creative. Use real-world examples where helpful.

Format your response in clean Markdown with clear sections, headers, and bullet points. Make it professional enough to present to stakeholders but practical enough to implement immediately.

Include specific recommendations for:
- Brand positioning and messaging
- Visual identity direction (colors, typography, style)
- Brand voice and tone guidelines
- Content strategy recommendations
- Practical next steps`
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7,
                max_completion_tokens: 8000
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `API Error: ${response.status}`);
        }
        
        const data = await response.json();
        const content = data.choices[0]?.message?.content || 'No content generated';
        
        state.generatedGuidelines = content;
        
        // Render the guidelines
        document.getElementById('loadingState').style.display = 'none';
        document.getElementById('guidelinesContent').style.display = 'block';
        document.getElementById('guidelinesContent').innerHTML = renderMarkdown(content);
        document.getElementById('step5Actions').style.display = 'flex';
        
    } catch (error) {
        console.error('Strategy generation failed:', error);
        document.getElementById('loadingState').innerHTML = `
            <div style="color: var(--error); text-align: center;">
                <p style="font-size: 2rem; margin-bottom: 12px;">⚠️</p>
                <p style="font-weight: 600;">Generation Failed</p>
                <p style="font-size: 0.85rem; margin-top: 8px;">${error.message}</p>
                <button class="btn-secondary" style="margin-top: 16px;" onclick="generateStrategy()">Try Again</button>
            </div>
        `;
    }
}

function buildStrategyPrompt() {
    const d = state.brandData;
    
    let prompt = `Create a complete brand strategy document for the following brand:\n\n`;
    prompt += `## Brand Overview\n`;
    prompt += `- **Brand Name:** ${d.brandName}\n`;
    prompt += `- **Industry:** ${d.industry}\n`;
    prompt += `- **Description:** ${d.description}\n`;
    prompt += `- **Existing Assets:** ${d.existingAssets}\n`;
    if (d.challenges) prompt += `- **Current Challenges:** ${d.challenges}\n`;
    
    prompt += `\n## Market Positioning\n`;
    prompt += `- **Target Audience:** ${d.targetAudience}\n`;
    if (d.competitors) prompt += `- **Competitors:** ${d.competitors}\n`;
    prompt += `- **Unique Value Proposition:** ${d.uniqueValue}\n`;
    if (d.brandPromise) prompt += `- **Brand Promise:** ${d.brandPromise}\n`;
    prompt += `- **Price Position:** ${d.pricePosition}\n`;
    
    prompt += `\n## Brand Personality\n`;
    prompt += `- **Archetype:** ${d.archetype}\n`;
    prompt += `- **Voice:** Formal/Casual: ${d.voiceFormal}%, Serious/Playful: ${d.voiceSerious}%, Technical/Simple: ${d.voiceTechnical}%, Luxurious/Accessible: ${d.voiceLuxurious}%\n`;
    if (d.brandValues) prompt += `- **Core Values:** ${d.brandValues}\n`;
    if (d.brandMission) prompt += `- **Mission:** ${d.brandMission}\n`;
    
    prompt += `\n## Visual Identity Preferences\n`;
    if (d.colorPreferences) prompt += `- **Color Preferences:** ${d.colorPreferences}\n`;
    if (d.styleKeywords) prompt += `- **Style Keywords:** ${d.styleKeywords}\n`;
    if (d.designInspiration) prompt += `- **Design Inspiration:** ${d.designInspiration}\n`;
    prompt += `- **Logo Style:** ${d.logoStyle}\n`;
    prompt += `- **Typography:** ${d.typographyPreference}\n`;
    
    prompt += `\n---\n\nPlease create a comprehensive brand strategy document with the following sections:\n\n`;
    prompt += `1. **Executive Summary** - One-paragraph brand overview\n`;
    prompt += `2. **Brand Positioning** - Detailed positioning statement, competitive analysis, market gap\n`;
    prompt += `3. **Brand Identity** - Mission, vision, values, personality traits, archetype explanation\n`;
    prompt += `4. **Brand Voice & Messaging** - Tone of voice guidelines, key messages, tagline suggestions (3 options), elevator pitch\n`;
    prompt += `5. **Visual Identity Direction** - Specific color palette recommendations (with hex codes), typography pairings (specific font names), logo direction, visual style guide\n`;
    prompt += `6. **Content Strategy** - Content pillars, social media tone, content types, posting frequency recommendations\n`;
    prompt += `7. **Implementation Roadmap** - Priority actions for the first 30/60/90 days\n`;
    prompt += `8. **Brand Guidelines Summary** - Quick-reference do's and don'ts\n\n`;
    prompt += `Be specific with recommendations. Include actual hex color codes, specific font names from Google Fonts, and concrete examples.`;
    
    return prompt;
}

function regenerateStrategy() {
    generateStrategy();
}

// ===== Simple Markdown Renderer =====
function renderMarkdown(text) {
    let html = text;
    
    // Headers
    html = html.replace(/^### (.*$)/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gm, '<h1>$1</h1>');
    
    // Bold and italic
    html = html.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>');
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    
    // Code blocks
    html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
    html = html.replace(/`(.*?)`/g, '<code>$1</code>');
    
    // Blockquotes
    html = html.replace(/^> (.*$)/gm, '<blockquote>$1</blockquote>');
    
    // Horizontal rules
    html = html.replace(/^---$/gm, '<hr>');
    
    // Unordered lists
    html = html.replace(/^\- (.*$)/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');
    
    // Ordered lists
    html = html.replace(/^\d+\. (.*$)/gm, '<li>$1</li>');
    
    // Paragraphs
    html = html.replace(/\n\n/g, '</p><p>');
    html = '<p>' + html + '</p>';
    
    // Clean up
    html = html.replace(/<p><(h[1-3]|ul|ol|pre|blockquote|hr)/g, '<$1');
    html = html.replace(/<\/(h[1-3]|ul|ol|pre|blockquote)><\/p>/g, '</$1>');
    html = html.replace(/<p><\/p>/g, '');
    
    return html;
}

// ===== Export Functions =====
function downloadGuidelines() {
    const content = state.generatedGuidelines;
    if (!content) {
        showError('No guidelines generated yet');
        return;
    }
    
    // Create a simple HTML file for download
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Brand Strategy - ${state.brandData.brandName || 'Brand'}</title>
    <style>
        body { font-family: 'Inter', -apple-system, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; line-height: 1.8; color: #333; }
        h1 { color: #6c5ce7; border-bottom: 2px solid #6c5ce7; padding-bottom: 10px; }
        h2 { color: #a29bfe; margin-top: 32px; }
        h3 { color: #555; }
        code { background: #f0f0f0; padding: 2px 6px; border-radius: 4px; }
        pre { background: #f5f5f5; padding: 16px; border-radius: 8px; overflow-x: auto; }
        blockquote { border-left: 3px solid #6c5ce7; padding-left: 16px; color: #666; font-style: italic; }
        ul, ol { margin-left: 20px; }
        li { margin-bottom: 6px; }
        @media print { body { margin: 0; } }
    </style>
</head>
<body>
    ${renderMarkdown(content)}
</body>
</html>`;
    
    downloadFile(`brand-strategy-${state.brandData.brandName || 'brand'}.html`, htmlContent, 'text/html');
}

function downloadColors() {
    const content = state.generatedGuidelines;
    // Extract hex codes from the content
    const hexCodes = content.match(/#[0-9a-fA-F]{6}/g) || [];
    const uniqueColors = [...new Set(hexCodes)];
    
    let colorContent = `Brand Color Palette - ${state.brandData.brandName || 'Brand'}\n`;
    colorContent += `========================================\n\n`;
    
    if (uniqueColors.length > 0) {
        colorContent += `Extracted Colors:\n`;
        uniqueColors.forEach(color => {
            colorContent += `  ${color}\n`;
        });
    } else {
        colorContent += `No specific hex codes found in the strategy.\n`;
        colorContent += `Check the full brand guidelines for color recommendations.\n`;
    }
    
    downloadFile(`color-palette-${state.brandData.brandName || 'brand'}.txt`, colorContent, 'text/plain');
}

function downloadTypography() {
    const content = state.generatedGuidelines;
    // Extract font-related sections
    const fontSection = content.match(/(?:typography|font|typeface)[\s\S]*?(?=\n##|\n#|$)/gi) || [];
    
    let typoContent = `Typography Guide - ${state.brandData.brandName || 'Brand'}\n`;
    typoContent += `========================================\n\n`;
    typoContent += fontSection.join('\n\n') || 'Check the full brand guidelines for typography recommendations.\n';
    
    downloadFile(`typography-guide-${state.brandData.brandName || 'brand'}.txt`, typoContent, 'text/plain');
}

function downloadVoice() {
    const content = state.generatedGuidelines;
    const voiceSection = content.match(/(?:voice|tone|messaging)[\s\S]*?(?=\n##|\n#|$)/gi) || [];
    
    let voiceContent = `Brand Voice Guide - ${state.brandData.brandName || 'Brand'}\n`;
    voiceContent += `========================================\n\n`;
    voiceContent += voiceSection.join('\n\n') || 'Check the full brand guidelines for voice recommendations.\n';
    
    downloadFile(`voice-guide-${state.brandData.brandName || 'brand'}.txt`, voiceContent, 'text/plain');
}

function downloadSocial() {
    const content = state.generatedGuidelines;
    const socialSection = content.match(/(?:content|social|posting)[\s\S]*?(?=\n##|\n#|$)/gi) || [];
    
    let socialContent = `Social Media Kit - ${state.brandData.brandName || 'Brand'}\n`;
    socialContent += `========================================\n\n`;
    socialContent += socialSection.join('\n\n') || 'Check the full brand guidelines for content strategy recommendations.\n';
    
    downloadFile(`social-kit-${state.brandData.brandName || 'brand'}.txt`, socialContent, 'text/plain');
}

function downloadAll() {
    // Download all files sequentially
    downloadGuidelines();
    setTimeout(() => downloadColors(), 500);
    setTimeout(() => downloadTypography(), 1000);
    setTimeout(() => downloadVoice(), 1500);
    setTimeout(() => downloadSocial(), 2000);
}

function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// ===== Start Over =====
function startOver() {
    if (confirm('Start a new brand? All current data will be cleared.')) {
        state.brandData = {};
        state.generatedGuidelines = '';
        state.currentStep = 1;
        
        // Clear form fields
        document.querySelectorAll('input[type="text"], textarea').forEach(el => el.value = '');
        document.querySelectorAll('input[type="radio"]').forEach(el => el.checked = false);
        document.querySelectorAll('select').forEach(el => el.selectedIndex = 0);
        document.querySelectorAll('input[type="range"]').forEach(el => el.value = 50);
        
        goToStep(1);
    }
}

// ===== Keyboard Shortcuts =====
document.addEventListener('keydown', (e) => {
    // Escape closes modal
    if (e.key === 'Escape') {
        closeSettings();
    }
});

// ===== Click outside modal to close =====
document.getElementById('settingsModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('settingsModal')) {
        closeSettings();
    }
});
