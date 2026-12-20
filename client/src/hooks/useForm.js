import { useState } from 'react';

/**
 * Keeps the values and errors of a form.
 * `validate` returns { field: message } for problems found in the browser. Messages from
 * the API use the same shape, so both show up under the matching field.
 */
export function useForm(initialValues, validate = () => ({})) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setSubmitting] = useState(false);

  const setValue = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined, form: undefined }));
  };

  /** Props for an input, select or textarea. */
  const bind = (name) => ({
    name,
    value: values[name],
    onChange: (event) => setValue(name, event.target.value),
  });

  const handleSubmit = (onSubmit) => async (event) => {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (error) {
      const fields = error.fields ?? {};
      const shownNextToField = Object.keys(fields).some((name) => name in values);
      setErrors({ ...fields, form: shownNextToField ? undefined : error.message });
    } finally {
      setSubmitting(false);
    }
  };

  return { values, errors, isSubmitting, setValue, bind, handleSubmit };
}
