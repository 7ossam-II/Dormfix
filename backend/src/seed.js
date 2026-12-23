// Demo data so the app can be used and demonstrated right after the first start.
const bcrypt = require('bcryptjs');

module.exports = function seed(db) {
  const addUser = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)');
  addUser.run('Dorm Admin', 'admin@dormfix.com', bcrypt.hashSync('Admin@123', 10), 'admin');
  addUser.run('Amina Yusuf', 'amina@dormfix.com', bcrypt.hashSync('Student@123', 10), 'student');
  addUser.run('Lucas Silva', 'lucas@dormfix.com', bcrypt.hashSync('Student@123', 10), 'student');

  const addBuilding = db.prepare('INSERT INTO buildings (name) VALUES (?)');
  const addRoom = db.prepare('INSERT INTO rooms (building_id, room_number) VALUES (?, ?)');
  for (const name of ['Building 1', 'Building 2', 'Building 3']) {
    const { lastInsertRowid: buildingId } = addBuilding.run(name);
    for (const room of ['101', '102', '201', '202', '301', '305']) addRoom.run(buildingId, room);
  }

  const addCategory = db.prepare('INSERT INTO categories (name) VALUES (?)');
  for (const name of ['Plumbing', 'Electrical', 'Furniture', 'Internet', 'Air Conditioning', 'Other']) {
    addCategory.run(name);
  }

  // user_id 2 = Amina, 3 = Lucas. Room ids: Building 1 = 1-6, Building 2 = 7-12, Building 3 = 13-18.
  const addRequest = db.prepare(`INSERT INTO requests (user_id, room_id, category_id, title, description, priority, status)
                                 VALUES (?, ?, ?, ?, ?, ?, ?)`);
  addRequest.run(2, 6, 1, 'Shower is leaking', 'Water keeps dripping from the shower head even when it is closed.', 'high', 'in_progress');
  addRequest.run(2, 6, 4, 'No Wi-Fi in the room', 'The Wi-Fi signal disappeared two days ago.', 'medium', 'pending');
  addRequest.run(3, 9, 2, 'Desk lamp socket broken', 'The socket next to the desk does not work.', 'medium', 'resolved');
  addRequest.run(3, 9, 5, 'Air conditioner is noisy', 'The AC makes a loud noise at night.', 'low', 'pending');
  addRequest.run(2, 6, 3, 'Wardrobe door fell off', 'The left wardrobe door came off its hinge.', 'low', 'rejected');

  const addComment = db.prepare('INSERT INTO comments (request_id, user_id, content) VALUES (?, ?, ?)');
  addComment.run(1, 1, 'A plumber will come on Tuesday morning.');
  addComment.run(1, 2, 'Thank you, I will be in the room.');
  addComment.run(3, 1, 'The socket was replaced today.');
  addComment.run(5, 1, 'This was already fixed last week, please check again and open a new request if needed.');
};
