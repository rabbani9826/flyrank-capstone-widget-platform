
import React, { useEffect, useState } from 'react';
import './style.css';

const API_URL =
    import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Identify rating fields, including fields stored as type "number"
function isRatingField(field) {
    const name = String(field?.name || '').toLowerCase();
    const label = String(field?.label || '').toLowerCase();

    return (
        field?.type === 'rating' ||
        name === 'rating' ||
        label.includes('rating') ||
        label.includes('stars')
    );
}

// Initialize form fields
function getInitialForm(fields = []) {
    const initial = {};

    fields.forEach((field) => {
        if (field.name) {
            initial[field.name] = isRatingField(field) ? '5' : '';
        }
    });

    return initial;
}

function App() {
    const params = new URLSearchParams(window.location.search);
    const widgetId = params.get('widgetId') || params.get('id');

    const [widget, setWidget] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState({});
    const [honeypot, setHoneypot] = useState('');

    // Load public widget
    useEffect(() => {
        async function loadWidget() {
            if (!widgetId) {
                setError('Widget ID is missing from the URL.');
                setLoading(false);
                return;
            }

            try {
                const response = await fetch(
                    `${API_URL}/public/widgets/${widgetId}`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || 'Widget not found'
                    );
                }

                setWidget(data.widget);
                setForm(getInitialForm(data.widget.fields || []));
            } catch (err) {
                setError(err.message || 'Failed to load widget.');
            } finally {
                setLoading(false);
            }
        }

        loadWidget();
    }, [widgetId]);

    // Handle input changes
    function handleChange(name, value) {
        const field = widget?.fields?.find(
            (item) => item.name === name
        );

        // Rating must always be an integer between 1 and 5
        if (isRatingField(field)) {
            if (!['1', '2', '3', '4', '5'].includes(value)) {
                return;
            }
        }

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    }

    // Submit visitor response
    async function handleSubmit(e) {
        e.preventDefault();

        if (submitting) return;

        setError('');

        const fields = Array.isArray(widget?.fields)
            ? widget.fields
            : [];

        // Validate required fields and rating values
        for (const field of fields) {
            if (!field.name) continue;

            const value = form[field.name] ?? '';

            if (field.required && String(value).trim() === '') {
                setError(`${field.label || field.name} is required.`);
                return;
            }

            if (isRatingField(field)) {
                const rating = Number(value);

                if (
                    !Number.isInteger(rating) ||
                    rating < 1 ||
                    rating > 5
                ) {
                    setError(
                        `${field.label || field.name} must be between 1 and 5.`
                    );
                    return;
                }
            }
        }

        setSubmitting(true);

        try {
            const visitorData = {};

            fields.forEach((field) => {
                if (!field.name) return;

                const value = form[field.name] ?? '';

                visitorData[field.name] = isRatingField(field)
                    ? Number(value)
                    : field.type === 'number'
                        ? (value === '' ? '' : Number(value))
                        : String(value).trim();
            });

            const response = await fetch(
                `${API_URL}/public/widgets/${widgetId}/submissions`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        visitor_data: visitorData,
                        honeypot
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Submission failed'
                );
            }

            setSuccess(true);
            setForm(getInitialForm(fields));
            setHoneypot('');
        } catch (err) {
            setError(err.message || 'Submission failed.');
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return (
            <div className="message">
                Loading widget...
            </div>
        );
    }

    if (error && !widget) {
        return (
            <div className="message error">
                {error}
            </div>
        );
    }

    if (success) {
        return (
            <div className="message success">
                <h1>Thank You!</h1>
                <p>
                    Your response has been submitted successfully.
                </p>
                <button onClick={() => setSuccess(false)}>
                    Submit Another Response
                </button>
            </div>
        );
    }

    const fields = Array.isArray(widget?.fields)
        ? widget.fields
        : [];

    return (
        <main className="widget-container">
            <form
                className="feedback-card"
                onSubmit={handleSubmit}
            >
                <h1>
                    {widget?.title || 'Customer Feedback'}
                </h1>

                <p>
                    {widget?.description || 'We value your feedback!'}
                </p>

                {/* Honeypot spam protection */}
                <div
                    aria-hidden="true"
                    style={{
                        position: 'absolute',
                        left: '-10000px',
                        width: '1px',
                        height: '1px',
                        overflow: 'hidden'
                    }}
                >
                    <label htmlFor="company_website">
                        Leave this field empty
                    </label>

                    <input
                        id="company_website"
                        type="text"
                        name="company_website"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                        tabIndex={-1}
                        autoComplete="off"
                    />
                </div>

                {error && (
                    <div className="error">
                        {error}
                    </div>
                )}

                {fields.map((field) => {
                    if (!field.name) return null;

                    const value = form[field.name] ?? '';
                    const label = field.label || field.name;
                    const required = Boolean(field.required);

                    // Textarea
                    if (field.type === 'textarea') {
                        return (
                            <React.Fragment key={field.name}>
                                <label htmlFor={field.name}>
                                    {label}{required && ' *'}
                                </label>

                                <textarea
                                    id={field.name}
                                    name={field.name}
                                    placeholder={field.placeholder || ''}
                                    value={value}
                                    onChange={(e) =>
                                        handleChange(field.name, e.target.value)
                                    }
                                    required={required}
                                    rows="5"
                                />
                            </React.Fragment>
                        );
                    }

                    // Rating: always show only options 1 to 5
                    if (isRatingField(field)) {
                        return (
                            <React.Fragment key={field.name}>
                                <label htmlFor={field.name}>
                                    {label}{required && ' *'}
                                </label>

                                <select
                                    id={field.name}
                                    name={field.name}
                                    value={value}
                                    onChange={(e) =>
                                        handleChange(field.name, e.target.value)
                                    }
                                    required={required}
                                >
                                    <option value="5">5 Stars</option>
                                    <option value="4">4 Stars</option>
                                    <option value="3">3 Stars</option>
                                    <option value="2">2 Stars</option>
                                    <option value="1">1 Star</option>
                                </select>
                            </React.Fragment>
                        );
                    }

                    // Standard inputs
                    const allowedTypes = [
                        'text',
                        'email',
                        'number',
                        'tel',
                        'url',
                        'date'
                    ];

                    const inputType = allowedTypes.includes(field.type)
                        ? field.type
                        : 'text';

                    return (
                        <React.Fragment key={field.name}>
                            <label htmlFor={field.name}>
                                {label}{required && ' *'}
                            </label>

                            <input
                                id={field.name}
                                type={inputType}
                                name={field.name}
                                placeholder={field.placeholder || ''}
                                value={value}
                                onChange={(e) =>
                                    handleChange(field.name, e.target.value)
                                }
                                required={required}
                                min={field.min}
                                max={field.max}
                            />
                        </React.Fragment>
                    );
                })}

                <button
                    type="submit"
                    disabled={submitting}
                >
                    {submitting
                        ? 'Submitting...'
                        : widget?.button_text || 'Submit'}
                </button>
            </form>
        </main>
    );
}

export default App;
