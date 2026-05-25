// api/providers.js
export default async function handler(req, res) {
    // Ensure it only accepts GET requests
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    // Grab the city name that Chatbase will send in the URL
    const searchCity = req.query.city;

    if (!searchCity) {
        return res.status(400).json({ error: 'Please provide a city parameter' });
    }

    const providerTypes = ['AC', 'AH', 'OC', 'PC'];
    let allProviders = [];

    // 1. Fetch from IWC
    for (const type of providerTypes) {
        try {
            const url = `https://sys1.iwc.com.ph/provider/fetch/?providerType=${type}&select=name,address,contact`;
            const response = await fetch(url);
            const data = await response.json();
            
            if (Array.isArray(data)) {
                allProviders = allProviders.concat(data);
            }
        } catch (error) {
            console.error(`Error fetching type ${type}:`, error);
        }
    }

    // 2. Filter the data by city
    const filteredResults = allProviders.filter(provider => {
        const providerCity = provider.address?.city; 
        if (!providerCity) return false;
        return providerCity.toLowerCase().includes(searchCity.toLowerCase());
    });

    // 3. Format the response specifically for the Chatbase AI to read easily
    const finalResponse = filteredResults.map(p => ({
        hospital_name: p.name.trim(),
        address: `${p.address.street || ''}, ${p.address.district || ''}, ${p.address.city || ''}`.replace(/^[,\s]+|[,\s]+$/g, '').replace(/,\s*,/g, ','),
        contact_numbers: p.contact?.number?.join(', ') || 'N/A',
        contact_emails: p.contact?.email?.join(', ') || 'N/A'
    }));

    // 4. Send the clean data back to Chatbase
    return res.status(200).json(finalResponse);
}