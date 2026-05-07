import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

export default function HomePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");

  const handleSubscribe = () => {
    if (email) {
      alert("Thanks for subscribing to our eco-tips newsletter!");
      setEmail("");
    } else {
      alert("Please enter a valid email address.");
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) api.get("/users/me").then((r) => setUser(r.data.user)).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      {/* TopNavBar */}
      <nav className="fixed top-0 w-full z-50 bg-emerald-50/70 backdrop-blur-xl shadow-sm">
        <div className="flex justify-between items-center px-6 py-4 max-w-7xl mx-auto">
          <div className="text-2xl font-black tracking-tighter text-emerald-800 cursor-pointer" onClick={() => window.scrollTo(0, 0)}>RideGreen</div>
          <div className="hidden md:flex items-center space-x-8">
            <button onClick={() => navigate(user ? "/app" : "/register")} className="font-headline font-bold text-sm tracking-tight text-emerald-900 border-b-2 border-emerald-600 transition-all duration-300">Find Ride</button>
            <button onClick={() => navigate("/register")} className="font-headline font-medium text-sm tracking-tight text-zinc-600 hover:text-emerald-700 transition-all duration-300">Offer Ride</button>
            <a className="font-headline font-medium text-sm tracking-tight text-zinc-600 hover:text-emerald-700 transition-all duration-300" href="#how-it-works">How it Works</a>
            <a className="font-headline font-medium text-sm tracking-tight text-zinc-600 hover:text-emerald-700 transition-all duration-300" href="#reviews">Reviews</a>
          </div>
          <div className="flex items-center space-x-4">
            {user ? (
              <button onClick={() => navigate("/app")} className="px-6 py-2 bg-primary text-on-primary rounded-full font-bold text-sm hover:opacity-90 active:scale-95 transition-all shadow-sm">Open Dashboard</button>
            ) : (
              <>
                <button onClick={() => navigate("/login")} className="px-4 py-2 font-medium text-sm text-emerald-700 hover:opacity-80 transition-all hidden sm:block">Sign In</button>
                <button onClick={() => navigate("/register")} className="px-6 py-2 bg-primary text-on-primary rounded-full font-bold text-sm hover:opacity-90 active:scale-95 transition-all shadow-md shadow-primary/20">Join Now</button>
              </>
            )}
          </div>
        </div>
      </nav>

      <main>
        {/* Hero Section */}
        <section className="relative pt-32 pb-20 px-6 overflow-hidden">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-12">
            <div className="flex-1 text-left z-10">
              <span className="inline-block px-4 py-1.5 mb-6 rounded-full bg-primary-container/20 text-on-primary-container font-semibold text-xs tracking-wider uppercase">The Conscious Commute</span>
              <h1 className="text-5xl md:text-7xl font-extrabold text-on-surface leading-[1.1] tracking-tight mb-8 font-headline">
                Ride Together, <br /><span className="text-primary">Save the Planet</span>
              </h1>
              <p className="text-lg text-on-surface-variant mb-10 max-w-lg leading-relaxed">
                The eco-friendly ride-sharing network built exclusively for university students. Reduce your carbon footprint and split the fare.
              </p>
              <div className="flex flex-wrap gap-4">
                <button onClick={() => navigate(user ? "/app" : "/register")} className="px-8 py-4 bg-primary text-on-primary rounded-full font-bold text-lg hover:opacity-90 active:scale-95 transition-all shadow-xl shadow-primary/20">
                  {user ? "Open Dashboard" : "Find a Ride"}
                </button>
                <button onClick={() => navigate("/register")} className="px-8 py-4 bg-surface-container-highest text-on-surface font-bold text-lg rounded-full hover:bg-surface-dim active:scale-95 transition-all">
                  Offer a Ride
                </button>
              </div>
            </div>
            <div className="flex-1 relative">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl rotate-2">
                <img alt="Students laughing together in a car" className="w-full aspect-[4/5] object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDECnMa2BXRuA61hZK9y_cnh0A6YbTp-00qUI_z2YBzpIoc245YPdR8LlwQoUnVGYZMDZex0Dny8Smwm6PHBnBGf5QugGyCBYEaTRBPgsjTDGlWQtxRRt4fQQWrluaJ9D2ptO_IzXaXq2J5vex-IGvcwIUHMzEmD7hqiILWU6wtbdWIythuXyaRG7dhBDIMDFNvhGG0Kp-MZVG3rHsEP-NMLRyD5yeIptd5ngdq7NQ-2ANrP4scr5Rmy7wPrE1hiPuZlTI1a1byWL8" />
                <div className="absolute inset-0 bg-gradient-to-t from-primary/30 to-transparent"></div>
              </div>
              <div className="absolute -bottom-6 -left-6 bg-tertiary text-on-tertiary p-6 rounded-2xl shadow-xl -rotate-3 hidden md:block">
                <div className="flex items-center gap-3 mb-2">
                  <span className="material-symbols-outlined text-3xl">eco</span>
                  <span className="font-bold text-2xl tracking-tighter">1,240kg</span>
                </div>
                <p className="text-sm font-medium opacity-90">CO₂ Saved this week</p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Bento Grid */}
        <section className="py-24 px-6 bg-surface-container-low">
          <div className="max-w-7xl mx-auto">
            <div className="mb-16 text-center">
              <h2 className="text-3xl md:text-4xl font-bold mb-4 font-headline">Engineered for Students</h2>
              <p className="text-on-surface-variant">Sustainable travel meets modern convenience.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-surface-container-lowest p-8 rounded-xl flex flex-col items-start hover:shadow-lg transition-all duration-300">
                <div className="w-14 h-14 bg-secondary-container rounded-xl flex items-center justify-center text-primary mb-6">
                  <span className="material-symbols-outlined text-3xl">chat</span>
                </div>
                <h3 className="text-xl font-bold mb-3 font-headline">Real-time Chat</h3>
                <p className="text-on-surface-variant leading-relaxed">Coordinate pickup locations and times seamlessly with our built-in student messenger.</p>
              </div>
              <div className="bg-primary text-on-primary p-8 rounded-xl flex flex-col items-start scale-105 shadow-xl shadow-primary/10">
                <div className="w-14 h-14 bg-primary-container/30 rounded-xl flex items-center justify-center text-on-primary mb-6">
                  <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>eco</span>
                </div>
                <h3 className="text-xl font-bold mb-3 font-headline">CO₂ Savings</h3>
                <p className="opacity-90 leading-relaxed">Track your environmental impact with every mile shared. Watch your carbon-free forest grow as you commute.</p>
              </div>
              <div className="bg-surface-container-lowest p-8 rounded-xl flex flex-col items-start hover:shadow-lg transition-all duration-300">
                <div className="w-14 h-14 bg-tertiary-fixed rounded-xl flex items-center justify-center text-tertiary mb-6">
                  <span className="material-symbols-outlined text-3xl">verified_user</span>
                </div>
                <h3 className="text-xl font-bold mb-3 font-headline">Secure Payments</h3>
                <p className="text-on-surface-variant leading-relaxed">Fast, cashless transactions with student-protected security layers for total peace of mind.</p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="py-24 px-6 bg-surface">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row gap-16 items-center">
              <div className="flex-1 order-2 md:order-1">
                <div className="grid grid-cols-1 gap-12">
                  <div className="flex gap-6 items-start">
                    <div className="flex-shrink-0 w-12 h-12 bg-primary rounded-full flex items-center justify-center text-on-primary font-bold">1</div>
                    <div>
                      <h3 className="text-xl font-bold mb-2 font-headline">Verify Student ID</h3>
                      <p className="text-on-surface-variant">Sign up using your university email to join our exclusive campus network.</p>
                    </div>
                  </div>
                  <div className="flex gap-6 items-start">
                    <div className="flex-shrink-0 w-12 h-12 bg-primary rounded-full flex items-center justify-center text-on-primary font-bold">2</div>
                    <div>
                      <h3 className="text-xl font-bold mb-2 font-headline">Book or List a Ride</h3>
                      <p className="text-on-surface-variant">Find a seat in a car or offer yours to others heading in the same direction.</p>
                    </div>
                  </div>
                  <div className="flex gap-6 items-start">
                    <div className="flex-shrink-0 w-12 h-12 bg-primary rounded-full flex items-center justify-center text-on-primary font-bold">3</div>
                    <div>
                      <h3 className="text-xl font-bold mb-2 font-headline">Travel Safely</h3>
                      <p className="text-on-surface-variant">Enjoy a social commute while reducing traffic and emissions on campus.</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex-1 order-1 md:order-2">
                <div className="rounded-[2.5rem] bg-surface-container-high p-8 relative">
                  <img alt="RideGreen mobile app interface" className="rounded-2xl shadow-2xl" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDj55V_kW4CMaiWFn-d1oBh_iKNd_D_-eUPBJJNZIYbAUqHYlDmJ25sznNxX62pL6RUI0n74CVxbZWE7XyUfRsyryIJdykSUIBJyLqx3N0vALGBPF-f1nUOXPk1n3XjcXCDwF6qiFt8oISYAMoI1xESTaWemD6_jTN1r3KXPLisYkjfaXkEvCGzPWRmpwVj33xaMDN0Q8O8cIIEWARP0qN1nrXdgUCHHyrKAT7jeAifvs9UD-arMOMukoLENFw2rQyPuKnoP7eYVwI" />
                  <div className="absolute -top-4 -right-4 bg-primary-container text-on-primary-container px-6 py-4 rounded-2xl font-bold shadow-lg">
                    Simple & Fast
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Why Students Prefer Us */}
        <section className="py-24 px-6 bg-zinc-950 text-surface overflow-hidden relative">
          <div className="max-w-7xl mx-auto relative z-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
              <div>
                <h2 className="text-4xl md:text-5xl font-extrabold mb-8 tracking-tight font-headline">The #1 Campus Choice</h2>
                <div className="space-y-8">
                  <div className="group">
                    <div className="flex items-center gap-4 mb-3">
                      <span className="material-symbols-outlined text-primary-fixed-dim text-3xl">school</span>
                      <h4 className="text-xl font-bold font-headline">Verified Campus Peers</h4>
                    </div>
                    <p className="text-zinc-400">Rest easy knowing you're traveling with fellow students verified by university databases.</p>
                  </div>
                  <div className="group">
                    <div className="flex items-center gap-4 mb-3">
                      <span className="material-symbols-outlined text-primary-fixed-dim text-3xl">energy_savings_leaf</span>
                      <h4 className="text-xl font-bold font-headline">Eco-friendly Commuting</h4>
                    </div>
                    <p className="text-zinc-400">Fewer cars on the road means a healthier environment for our university and the planet.</p>
                  </div>
                  <div className="group">
                    <div className="flex items-center gap-4 mb-3">
                      <span className="material-symbols-outlined text-primary-fixed-dim text-3xl">savings</span>
                      <h4 className="text-xl font-bold font-headline">Budget-friendly Rates</h4>
                    </div>
                    <p className="text-zinc-400">Save up to 70% compared to traditional ride-shares or campus parking passes.</p>
                  </div>
                </div>
              </div>
              <div className="relative">
                <div className="aspect-square bg-gradient-to-tr from-primary to-emerald-900 rounded-full blur-[100px] opacity-20 absolute inset-0"></div>
                <img alt="Students chatting by a car" className="relative rounded-3xl shadow-2xl grayscale hover:grayscale-0 transition-all duration-700" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBH-I4xbUn1FVZWAgl9rv8i1oZ88UirjAT3JPBapBJf3qgCA4jaHTYaNNxj9REIoYjSfRWjRdx6sgAjc4w-XgY2RFZJynSm_f41h2pOPvNDZe0H3QLCZVe8hMURAI1TS50wLzx_ced0S3GO1QIpY1CTfLfZ_28U-FZA0O2E48LkB4uteqGNxuZtzfjyOdYqo5IU7O109beNnDYqc5EyWm3x5QQQIW6PbJuJNCLT5w6MIC8eVR1dFacNp_48turOEuUFYw3QPKmOChc" />
              </div>
            </div>
          </div>
        </section>

        {/* Student Reviews */}
        <section id="reviews" className="py-24 px-6 bg-surface">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4 font-headline">From the Community</h2>
              <p className="text-on-surface-variant">Hear from students who are changing the way campuses move.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/10 hover:border-primary/30 transition-all group">
                <div className="flex items-center gap-4 mb-6">
                  <img alt="Student profile" className="w-14 h-14 rounded-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBhMk-QLEszLstvRyDHy4OXQVQIwoKJnNy8FZDBhPAULnuQxsYOJsd_AQnpiqIi9aK2shk2rdMYVvnx9tDRConds3raae7syMdsP7O4I8Y0GnfK_0lxeUcVuztolqMjanAjQ016XtkErjOnVngMmckil1Rwdd3b8N34Ulkj7KEQR3OkvkYceaDCND04j52yb0AejH9ZxRg921Ot5AgDlKtyMxFD_bNsrzGPMVmTEPM8A2Jlyb9bhiBs1trZ894jFDOsVMDtJl6eUKY" />
                  <div>
                    <h4 className="font-bold">Alex Rivera</h4>
                    <p className="text-sm text-secondary font-medium">Stanford University</p>
                  </div>
                </div>
                <p className="italic text-on-surface-variant leading-relaxed">"RideGreen made my daily commute from Palo Alto stress-free. I've met three amazing study buddies through the app!"</p>
                <div className="mt-4 flex text-primary">
                  {[...Array(5)].map((_, i) => <span key={i} className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>)}
                </div>
              </div>
              <div className="bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/10 hover:border-primary/30 transition-all group">
                <div className="flex items-center gap-4 mb-6">
                  <img alt="Student profile" className="w-14 h-14 rounded-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDM7viOgsvleNVYszxCLiO5LDi1e-OzJ2JmpuRidze-JABmlb6pJwOfEy4DDBmoj158NyqI_lbQkdPeQVXAc-HYsF8tdq04E7Qwv2pFLr9f5tk8YKvSeHeWox12zsyB4Du5oqF4cW_4U7OlDuJ5LOtbBd-uebklYtOvNw4IXsPdnI4zQpDVu8LizGz2hH1Hd7oZM6Oyf_qiKQY5H67yEZ9Uo9QBeOzgSC7KeLg7m8bBCPrP6CkveLi54htVDH9qnWN6h6RXLD2-FC4" />
                  <div>
                    <h4 className="font-bold">Chloe Chen</h4>
                    <p className="text-sm text-secondary font-medium">UC Berkeley</p>
                  </div>
                </div>
                <p className="italic text-on-surface-variant leading-relaxed">"The CO2 tracker is addictive! It feels great to see exactly how much I'm helping the environment every single day."</p>
                <div className="mt-4 flex text-primary">
                  {[...Array(5)].map((_, i) => <span key={i} className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>)}
                </div>
              </div>
              <div className="bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/10 hover:border-primary/30 transition-all group">
                <div className="flex items-center gap-4 mb-6">
                  <img alt="Student profile" className="w-14 h-14 rounded-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuChZZofxWtW4Cvxa7uLRqIjJKtFcnp3m0c3pn71Rrt_Ic3bkfZwxk6oh9MatOhco7JE4DqTnDTgHPod7CrILVsHQrbvq9Y_bnLc2CZeGhyR7ofDy2dMzUELWUygvEru1PMzo2vhKqkztND8I3pUHpwqEM3NBw0Gq_E6fjDowpiE1rRUAmDdnz244nJku6OoUXFOhiyNVY_gf68xEq-Zm-Dku6YgfWEXCKVLPx5tQfb7Xy0zNdJfeSuBukX8oqyu4a1Axxd13MtVnrc" />
                  <div>
                    <h4 className="font-bold">Jordan Smith</h4>
                    <p className="text-sm text-secondary font-medium">MIT</p>
                  </div>
                </div>
                <p className="italic text-on-surface-variant leading-relaxed">"As a driver, I've offset my entire gas bill just by picking up people who were already going to my lab. It's a no-brainer."</p>
                <div className="mt-4 flex text-primary">
                  {[...Array(5)].map((_, i) => <span key={i} className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>)}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-zinc-100 w-full py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 px-6 max-w-7xl mx-auto">
          <div className="col-span-1 md:col-span-1">
            <div className="text-xl font-bold text-emerald-800 mb-4 font-headline">RideGreen</div>
            <p className="font-body text-sm leading-relaxed text-zinc-500 mb-6">Building a more sustainable campus through collaborative transit.</p>
            <div className="flex space-x-4">
              <span className="material-symbols-outlined text-emerald-700 cursor-pointer hover:text-emerald-500 transition-colors">public</span>
              <span className="material-symbols-outlined text-emerald-700 cursor-pointer hover:text-emerald-500 transition-colors">share</span>
              <span className="material-symbols-outlined text-emerald-700 cursor-pointer hover:text-emerald-500 transition-colors">notifications</span>
            </div>
          </div>
          <div>
            <h4 className="font-bold mb-4 text-emerald-700 font-headline">Company</h4>
            <ul className="space-y-2">
              <li><a className="font-body text-sm leading-relaxed text-zinc-500 hover:text-emerald-500 transition-colors" href="#">Sustainability Report</a></li>
              <li><a className="font-body text-sm leading-relaxed text-zinc-500 hover:text-emerald-500 transition-colors" href="#">Student Privacy</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-4 text-emerald-700 font-headline">Partners</h4>
            <ul className="space-y-2">
              <li><a className="font-body text-sm leading-relaxed text-zinc-500 hover:text-emerald-500 transition-colors" href="#">Campus Partners</a></li>
              <li><a className="font-body text-sm leading-relaxed text-zinc-500 hover:text-emerald-500 transition-colors" href="#">Help Center</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-4 text-emerald-700 font-headline">Newsletter</h4>
            <p className="font-body text-sm leading-relaxed text-zinc-500 mb-4">Get eco-tips and app updates.</p>
            <div className="flex">
              <input 
                className="bg-white border-none rounded-l-lg text-sm px-4 py-2 w-full text-zinc-900 focus:ring-2 focus:ring-emerald-500 outline-none" 
                placeholder="Email" 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubscribe()}
              />
              <button 
                onClick={handleSubscribe} 
                className="bg-primary text-on-primary px-4 py-2 rounded-r-lg font-bold text-sm hover:opacity-90 transition-opacity"
              >
                Send
              </button>
            </div>
          </div>
        </div>
        <div className="mt-12 pt-8 border-t border-zinc-200 text-center">
          <p className="font-body text-sm leading-relaxed text-zinc-500">© 2026 RideGreen. The Conscious Commute.</p>
        </div>
      </footer>
    </div>
  );
}

