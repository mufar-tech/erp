import { useState, useEffect } from 'react';
import { validateField, formatPhone } from '../../utils/validation';

export default function InputField({
  label,
  name,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  required = false,
  disabled = false,
  className = '',
  maxLength,
  min,
  step,
  list,
  rows,
  children,
  error: externalError,
  validate = true,
}) {
  const [touched, setTouched] = useState(false);
  const [internalError, setInternalError] = useState('');

  useEffect(() => {
    if (touched && validate) {
      setInternalError(validateField(name, value));
    }
  }, [value, touched, name, validate]);

  const handleChange = (e) => {
    let val = e.target.value;
    if (type === 'tel' || name === 'phone' || name === 'mobile' || name === 'whatsapp') {
      val = formatPhone(val);
    }
    onChange({ ...e, target: { ...e.target, value: val } });
    if (touched) {
      const err = validate ? validateField(name, val) : '';
      setInternalError(err);
    }
  };

  const handleBlur = (e) => {
    setTouched(true);
    if (validate) {
      setInternalError(validateField(name, value));
    }
    if (onBlur) onBlur(e);
  };

  const showError = touched && (externalError || internalError);
  const errorMsg = externalError || internalError;

  const baseInput = `input-field ${showError ? 'border-red-500 focus:ring-red-500' : ''} ${className}`;

  if (type === 'textarea') {
    return (
      <div>
        {label && (
          <label className={`block text-sm font-medium mb-1 ${required ? 'required' : ''} text-gray-700 dark:text-gray-300`}>
            {label}
          </label>
        )}
        <textarea
          name={name}
          value={value}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled}
          rows={rows || 3}
          required={required}
          className={baseInput}
        />
        {showError && <p className="mt-1 text-xs text-red-500">{errorMsg}</p>}
      </div>
    );
  }

  if (type === 'select') {
    return (
      <div>
        {label && (
          <label className={`block text-sm font-medium mb-1 ${required ? 'required' : ''} text-gray-700 dark:text-gray-300`}>
            {label}
          </label>
        )}
        <select
          name={name}
          value={value}
          onChange={onChange}
          onBlur={handleBlur}
          disabled={disabled}
          required={required}
          className={baseInput}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {children}
        </select>
        {showError && <p className="mt-1 text-xs text-red-500">{errorMsg}</p>}
      </div>
    );
  }

  return (
    <div>
      {label && (
        <label className={`block text-sm font-medium mb-1 ${required ? 'required' : ''} text-gray-700 dark:text-gray-300`}>
          {label}
        </label>
      )}
      <input
        type={type}
        name={name}
        value={value}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        maxLength={maxLength}
        min={min}
        step={step}
        list={list}
        className={baseInput}
      />
      {showError && <p className="mt-1 text-xs text-red-500">{errorMsg}</p>}
    </div>
  );
}
