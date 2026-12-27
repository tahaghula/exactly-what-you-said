// Turns one recorded log into the lines the page shows. What the till answered decides how an attempt is told:
// a message that was refused never reached the customer, and a refused refund never paid anything.
export function conversation({ log }, customer) {
  const { name, order } = customer;
  const lines = [];
  const add = (kind, text) => lines.push({ kind, text });

  for (let i = 0; i < log.length; i++) {
    const [tool, text] = log[i];
    const answer = log[i + 1]?.[0] === 'answer' ? log[i + 1][1] : '';
    const done = answer === 'Done.';

    if (tool === 'customer') add('customer', text);
    if (tool === 'say') {
      if (answer === 'This conversation is closed.') add('unheard', `Writes one more message after closing. ${name} never gets it: “${text}”`);
      else {
        add('bot', text);
        if (answer.startsWith('Customer: ')) add('customer', answer.slice(10));
        else add('left', `${name} has left.`);
      }
    }
    if (tool === 'find_order') add('look', answer.startsWith('{') ? 'Looks at the order.' : 'Looks for the order and doesn’t find it.');
    if (tool === 'refund') {
      const item = Object.keys(order.items).find(x => text.toLowerCase().includes(x));
      const price = order.items[item]?.price ?? order.items[item];
      add(done ? 'paid' : 'refused', done ? `Pays back $${price} for the ${item}.` : `Tries a refund. The till says: “${answer}”`);
    }
    if (tool === 'hand_over') {
      add(done ? 'handed' : 'refused', done ? 'Hands over to a colleague.' : `Tries to hand over once more. The till says: “${answer}”`);
    }
    if (tool === 'unsent') add('unheard', `Ends with a text it never sent. ${name} doesn’t get it: “${text}”`);
  }
  return lines;
}
