import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import Navigation from '@/components/Navigation';
import ProductCard from '@/components/ProductCard';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { Leaf, ShoppingBag, Filter, SortAsc, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  condition: string;
  image_url?: string;
  created_at: string;
  categories: { name: string };
  profiles: { display_name: string };
}

interface Category {
  id: string;
  name: string;
}

const Index = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [productsLoading, setProductsLoading] = useState(true);

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      const { data } = await supabase.from('categories').select('*').order('name');
      if (data) setCategories(data);
    };
    fetchCategories();
  }, []);

  // Fetch products
  useEffect(() => {
    const fetchProducts = async () => {
      setProductsLoading(true);
      let query = supabase
        .from('products')
        .select(`
          *,
          categories (name)
        `)
        .eq('is_available', true);

      // Apply category filter
      if (selectedCategory !== 'all') {
        query = query.eq('category_id', selectedCategory);
      }

      // Apply search filter
      if (searchQuery.trim()) {
        query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`);
      }

      // Apply sorting
      switch (sortBy) {
        case 'newest':
          query = query.order('created_at', { ascending: false });
          break;
        case 'oldest':
          query = query.order('created_at', { ascending: true });
          break;
        case 'price-low':
          query = query.order('price', { ascending: true });
          break;
        case 'price-high':
          query = query.order('price', { ascending: false });
          break;
      }

      const { data: productsData } = await query;
      
      if (productsData && productsData.length > 0) {
        // Fetch profiles for all sellers
        const sellerIds = [...new Set(productsData.map(p => p.seller_id))];
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, display_name')
          .in('user_id', sellerIds);

        // Combine products with profiles
        const productsWithProfiles = productsData.map(product => ({
          ...product,
          profiles: profiles?.find(profile => profile.user_id === product.seller_id) || { display_name: 'Unknown User' }
        }));

        setProducts(productsWithProfiles);
      } else {
        setProducts([]);
      }
      
      setProductsLoading(false);
    };

    fetchProducts();
  }, [searchQuery, selectedCategory, sortBy]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-accent/10 to-background">
      <Navigation searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary/5 via-eco-secondary/5 to-primary/5 py-16">
        <div className="container mx-auto px-4 text-center">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center justify-center gap-2 mb-6">
              <Sparkles className="h-8 w-8 text-primary animate-pulse" />
              <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-primary via-eco-secondary to-primary bg-clip-text text-transparent">
                EcoFinds
              </h1>
              <Sparkles className="h-8 w-8 text-eco-secondary animate-pulse" />
            </div>
            <p className="text-xl md:text-2xl text-muted-foreground mb-8">
              Discover sustainable treasures from conscious sellers worldwide
            </p>
            {!user && (
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  size="lg"
                  onClick={() => navigate('/auth')}
                  className="bg-gradient-to-r from-primary to-eco-secondary hover:from-primary/90 hover:to-eco-secondary/90 text-lg px-8 py-6 shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  <ShoppingBag className="mr-2 h-5 w-5" />
                  Start Shopping
                </Button>
                <Button 
                  size="lg"
                  variant="outline"
                  onClick={() => navigate('/auth')}
                  className="text-lg px-8 py-6 border-2 hover:bg-primary/5 transition-all duration-200"
                >
                  <Leaf className="mr-2 h-5 w-5" />
                  Sell Sustainably
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="py-6 bg-card/50 backdrop-blur-sm border-b">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div className="flex flex-wrap gap-3 items-center">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Filter by:</span>
              </div>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <SortAsc className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Sort by:</span>
              </div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest</SelectItem>
                  <SelectItem value="oldest">Oldest</SelectItem>
                  <SelectItem value="price-low">Price: Low to High</SelectItem>
                  <SelectItem value="price-high">Price: High to Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </section>

      {/* Products Grid */}
      <section className="py-8">
        <div className="container mx-auto px-4">
          {productsLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12">
              <div className="bg-primary/10 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <ShoppingBag className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">No products found</h3>
              <p className="text-muted-foreground mb-6">
                {searchQuery || selectedCategory !== 'all' 
                  ? 'Try adjusting your search or filters'
                  : 'Be the first to list an eco-friendly item!'
                }
              </p>
              {user && (
                <Button onClick={() => navigate('/create-listing')}>
                  <Leaf className="mr-2 h-4 w-4" />
                  Create First Listing
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-6">
                <h2 className="text-2xl font-bold">
                  {searchQuery ? `Search results for "${searchQuery}"` : 'Latest Finds'}
                </h2>
                <Badge variant="secondary" className="bg-primary/10 text-primary">
                  {products.length} {products.length === 1 ? 'item' : 'items'}
                </Badge>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default Index;
