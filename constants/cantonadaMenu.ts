/** Categorías de ejemplo para ordenar el catálogo (sin branding de cliente). */

export const CANTONADA_CATEGORIES = [
  {
    name: 'Sushi',
    items: [
      { name: 'Nigiri Salmón', description: 'Arroz con lámina de salmón fresco', price: 8.0, image: 'https://images.pexels.com/photos/2098085/pexels-photo-2098085.jpeg?auto=compress&cs=tinysrgb&w=400' },
      { name: 'Nigiri Atún', description: 'Arroz con lámina de atún rojo', price: 9.0, image: 'https://images.pexels.com/photos/315755/pexels-photo-315755.jpeg?auto=compress&cs=tinysrgb&w=400' },
      { name: 'Nigiri Camarón', description: 'Arroz con camarón cocido', price: 7.5, image: 'https://images.pexels.com/photos/2098086/pexels-photo-2098086.jpeg?auto=compress&cs=tinysrgb&w=400' },
      { name: 'Sashimi Mix', description: 'Selección de pescados frescos', price: 15.0, image: 'https://images.pexels.com/photos/2668418/pexels-photo-2668418.jpeg?auto=compress&cs=tinysrgb&w=400' },
    ],
  },
  {
    name: 'Makis',
    items: [
      { name: 'Maki California', description: 'Cangrejo, aguacate y pepino', price: 12.0, image: 'https://images.pexels.com/photos/1148086/pexels-photo-1148086.jpeg?auto=compress&cs=tinysrgb&w=400' },
      { name: 'Maki Salmón', description: 'Salmón y queso crema', price: 10.0, image: 'https://images.pexels.com/photos/1152237/pexels-photo-1152237.jpeg?auto=compress&cs=tinysrgb&w=400' },
      { name: 'Maki Atún', description: 'Atún y vegetales frescos', price: 11.0, image: 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=400&h=300&fit=crop' },
      { name: 'Maki Especial', description: 'Salmón, atún y aguacate', price: 14.0, image: 'https://images.pexels.com/photos/2098145/pexels-photo-2098145.jpeg?auto=compress&cs=tinysrgb&w=400' },
    ],
  },
  {
    name: 'Platos Calientes',
    items: [
      { name: 'Arroz Chaufa', description: 'Arroz frito estilo oriental', price: 18.0, image: 'https://images.pexels.com/photos/1647163/pexels-photo-1647163.jpeg?auto=compress&cs=tinysrgb&w=400' },
      { name: 'Lomo Saltado', description: 'Lomo fino con vegetales salteados', price: 22.0, image: 'https://images.pexels.com/photos/2338407/pexels-photo-2338407.jpeg?auto=compress&cs=tinysrgb&w=400' },
      { name: 'Tallarines Saltados', description: 'Tallarines con pollo y vegetales', price: 16.0, image: 'https://images.pexels.com/photos/2347311/pexels-photo-2347311.jpeg?auto=compress&cs=tinysrgb&w=400' },
      { name: 'Pollo Teriyaki', description: 'Pollo glaseado con salsa teriyaki', price: 20.0, image: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=400&h=300&fit=crop' },
    ],
  },
] as const;

export const CANTONADA_MENU_ITEMS = CANTONADA_CATEGORIES.flatMap(cat =>
  cat.items.map(item => ({
    name: item.name,
    description: item.description,
    price: item.price,
    category: cat.name,
    stock: 20,
    images: [{ url: item.image, preview: item.image }],
  }))
);
