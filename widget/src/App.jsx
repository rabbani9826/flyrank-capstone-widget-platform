
import React, { useEffect, useState } from 'react';
import './style.css';

const API_URL =
    import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function getInitialForm(fields = []) {
    const initial = {};

    fields.forEach((field) => {
        if (field.name) {
            initial[field.name] =
                field.type === 'rating' ? '5' : '';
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

    // Honeypot spam protection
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

                setForm(
                    getInitialForm(data.widget.fields)
                );

            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }

        loadWidget();
    }, [widgetId]);

    // Handle dynamic input changes
    function handleChange(name, value) {
        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    }

    // Submit visitor response
    async function handleSubmit(e) {
        e.preventDefault();

        setSubmitting(true);
        setError('');

        try {
            const fields = Array.isArray(widget.fields)
                ? widget.fields
                : [];

            const visitorData = {};

            fields.forEach((field) => {
                if (!field.name) return;

                const value = form[field.name] ?? '';

                visitorData[field.name] =
                    field.type === 'rating' ||
                    field.type === 'number'
                        ? Number(value)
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
                        honeypot: honeypot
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
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    // Loading state
    if (loading) {
        return (
            <div className="message">
                Loading widget...
            </div>
        );
    }

    // Error state
    if (error && !widget) {
        return (
            <div className="message error">
                {error}
            </div>
        );
    }

    // Success state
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

    // Dynamic widget fields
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
                    {widget?.description ||
                        'We value your feedback!'}
                </p>

                {/* Honeypot field - hidden from normal visitors */}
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
                        onChange={(e) =>
                            setHoneypot(e.target.value)
                        }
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

                    const label =
                        field.label || field.name;

                    const required = Boolean(field.required);

                    // Textarea
                    if (field.type === 'textarea') {
                        return (
                            <React.Fragment key={field.name}>
                                <label htmlFor={field.name}>
                                    {label}
                                    {required && ' *'}
                                </label>

                                <textarea
                                    id={field.name}
                                    name={field.name}
                                    placeholder={field.placeholder || ''}
                                    value={value}
                                    onChange={(e) =>
                                        handleChange(
                                            field.name,
                                            e.target.value
                                        )
                                    }
                                    required={required}
                                    rows="5"
                                />
                            </React.Fragment>
                        );
                    }

                    // Rating
                    if (field.type === 'rating') {
                        return (
                            <React.Fragment key={field.name}>
                                <label htmlFor={field.name}>
                                    {label}
                                    {required && ' *'}
                                </label>

                                <select
                                    id={field.name}
                                    name={field.name}
                                    value={value}
                                    onChange={(e) =>
                                        handleChange(
                                            field.name,
                                            e.target.value
                                        )
                                    }
                                    required={required}
                                >
                                    {[5, 4, 3, 2, 1].map(
                                        (number) => (
                                            <option
                                                key={number}
                                                value={number}
                                            >
                                                {number} Star
                                                {number > 1 ? 's' : ''}
                                            </option>
                                        )
                                    )}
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

                    const inputType = allowedTypes.includes(
                        field.type
                    )
                        ? field.type
                        : 'text';

                    return (
                        <React.Fragment key={field.name}>
                            <label htmlFor={field.name}>
                                {label}
                                {required && ' *'}
                            </label>

                            <input
                                id={field.name}
                                type={inputType}
                                name={field.name}
                                placeholder={field.placeholder || ''}
                                value={value}
                                onChange={(e) =>
                                    handleChange(
                                        field.name,
                                        e.target.value
                                    )
                                }
                                required={required}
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
