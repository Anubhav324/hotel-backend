import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  console.log(" Seeding...");

  await db.payment.deleteMany();
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.cartItem.deleteMany();
  await db.cart.deleteMany();
  await db.paymentMethod.deleteMany();
  await db.menuItem.deleteMany();
  await db.restaurant.deleteMany();
  await db.user.deleteMany();

  const hash = await bcrypt.hash("password123", 10);

  const admin = await db.user.create({
    data: { 
      name: "Super Admin",
      email: "admin@food.com",  
      password: hash,  
      role: "ADMIN",
      country: "INDIA"   },
  });
  await db.user.create({
    data: { 
      name: "India Manager",
      email: "manager.india@food.com",   
      password: hash, 
      role: "MANAGER", 
      country: "INDIA" },
  });
  await db.user.create({
    data: { 
      name: "America Manager", 
      email: "manager.america@food.com", 
      password: hash, 
      role: "MANAGER", 
      country: "AMERICA"},
  });
  await db.user.create({
    data: { 
      name: "India Member",   
      email: "member.india@food.com",    
      password: hash, 
      role: "MEMBER",  
      country: "INDIA"   },
  });
  await db.user.create({
    data: { 
      name: "America Member",  
      email: "member.america@food.com",  
      password: hash, role: "MEMBER",  
      country: "AMERICA" },
  });

  await db.restaurant.create({
    data: {
      name: "Biryani House", description: "Authentic Hyderabadi Biryani", country: "INDIA",
      menuItems: { create: [
        { name: "Chicken Biryani", price: 250, category: "Main Course" },
        { name: "Mutton Biryani",  price: 350, category: "Main Course" },
        { name: "Veg Biryani",     price: 180, category: "Main Course" },
        { name: "Raita",           price: 50,  category: "Sides"       },
      ]},
    },
  });

  await db.restaurant.create({
    data: {
      name: "Dosa Diner", description: "South Indian Specialties", country: "INDIA",
      menuItems: { create: [
        { name: "Masala Dosa",   price: 120, category: "Breakfast" },
        { name: "Idli Sambar",   price: 80,  category: "Breakfast" },
        { name: "Uttapam",       price: 100, category: "Breakfast" },
        { name: "Filter Coffee", price: 40,  category: "Beverages" },
      ]},
    },
  });

  await db.restaurant.create({
    data: {
      name: "Burger Barn", description: "Classic American Burgers", country: "AMERICA",
      menuItems: { create: [
        { name: "Classic Cheeseburger", price: 12, category: "Burgers" },
        { name: "BBQ Bacon Burger",     price: 15, category: "Burgers" },
        { name: "Veggie Burger",        price: 11, category: "Burgers" },
        { name: "French Fries",         price: 4,  category: "Sides"   },
      ]},
    },
  });

  await db.restaurant.create({
    data: {
      name: "Pizza Palace", description: "New York Style Pizza", country: "AMERICA",
      menuItems: { create: [
        { name: "Pepperoni Pizza",   price: 18, category: "Pizza"  },
        { name: "Margherita Pizza",  price: 16, category: "Pizza"  },
        { name: "BBQ Chicken Pizza", price: 20, category: "Pizza"  },
        { name: "Caesar Salad",      price: 8,  category: "Salads" },
      ]},
    },
  });

  await db.paymentMethod.create({
    data: { type: "card", details: "**** **** **** 4242", isDefault: true, userId: admin.id },
  });

  console.log(" Done\n");
  console.log("Test accounts (password: password123)");
  console.log(" ADMIN   (India)   : admin@food.com");
  console.log(" MANAGER (India)   : manager.india@food.com");
  console.log(" MANAGER (America) : manager.america@food.com");
  console.log(" MEMBER  (India)   : member.india@food.com");
  console.log("MEMBER  (America) : member.america@food.com");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
