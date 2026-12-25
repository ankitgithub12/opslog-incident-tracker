/**
 * Checks a form before it is sent. `rules` lists [field name, test, message] in the order to check.
 * Moves to the first field that fails and throws its message.
 */
export function checkForm(form, values, rules) {
  for (const [name, isValid, message] of rules) {
    if (!isValid(values[name].trim())) {
      form.elements[name].focus();
      throw new Error(message);
    }
  }
}

export const isEmail = (text) => text.includes('@');
