import { type InputHTMLAttributes, type TextareaHTMLAttributes, type ForwardRefExoticComponent, forwardRef, useState } from 'react';
import { formatInputTanggal, isoKeTanggalInput, tanggalInputKeIso } from '../../lib/tanggal';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
}

export const Input: ForwardRefExoticComponent<InputProps> = forwardRef<HTMLInputElement, InputProps>(
    ({ label, error, className = '', ...props }, ref) => {
        return (
            <div className="min-w-0 space-y-1.5">
                {label && (
                    <label className="block text-[13px] font-bold text-foreground break-words" htmlFor={props.id}>
                        {label}
                        {props.required && <span className="text-danger ml-1">*</span>}
                    </label>
                )}
                <input
                    ref={ref}
                    className={`w-full min-w-0 max-w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-border bg-card text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground disabled:bg-muted disabled:cursor-not-allowed ${error ? 'border-danger' : ''} ${className}`}
                    {...props}
                />
                {error && <p className="text-xs text-danger">{error}</p>}
            </div>
        );
    }
);

Input.displayName = 'Input';

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
    error?: string;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
    ({ label, error, className = '', ...props }, ref) => {
        return (
            <div className="min-w-0 space-y-1.5">
                {label && (
                    <label className="block text-[13px] font-bold text-foreground break-words" htmlFor={props.id}>
                        {label}
                        {props.required && <span className="text-danger ml-1">*</span>}
                    </label>
                )}
                <textarea
                    ref={ref}
                    className={`w-full min-w-0 max-w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-border bg-card text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground resize-none disabled:bg-muted disabled:cursor-not-allowed ${error ? 'border-danger' : ''} ${className}`}
                    {...props}
                />
                {error && <p className="text-xs text-danger">{error}</p>}
            </div>
        );
    }
);

TextArea.displayName = 'TextArea';

interface TanggalInputProps {
    label?: string;
    required?: boolean;
    /** Nilai ISO YYYY-MM-DD, sama seperti yang dikirim ke API. */
    value: string;
    onChange: (iso: string) => void;
    error?: string;
    id?: string;
}

/**
 * Isian tanggal DD/MM/YYYY yang tidak bergantung locale browser.
 * Menggantikan input type="date" yang bisa tampil mm/dd/yyyy.
 */
export function TanggalInput({ label, required, value, onChange, error, id }: TanggalInputProps) {
    const [state, setState] = useState(() => ({ iso: value, tampilan: isoKeTanggalInput(value) }));
    // Nilai dari induk berubah (mis. modal edit dibuka): samakan tampilan,
    // kecuali perubahan itu berasal dari ketikan sendiri.
    if (value !== state.iso) {
        setState({
            iso: value,
            tampilan: tanggalInputKeIso(state.tampilan) === value ? state.tampilan : isoKeTanggalInput(value),
        });
    }
    const tampilan = state.tampilan;

    const handleChange = (raw: string) => {
        const terformat = formatInputTanggal(raw);
        const iso = tanggalInputKeIso(terformat);
        setState({ iso, tampilan: terformat });
        onChange(iso);
    };

    const tidakValid = tampilan.length === 10 && !tanggalInputKeIso(tampilan);

    return (
        <Input
            id={id}
            type="text"
            label={label}
            required={required}
            placeholder="DD/MM/YYYY"
            inputMode="numeric"
            autoComplete="off"
            maxLength={10}
            value={tampilan}
            onChange={(e) => handleChange(e.target.value)}
            error={error || (tidakValid ? 'Tanggal tidak valid, format DD/MM/YYYY.' : undefined)}
        />
    );
}
