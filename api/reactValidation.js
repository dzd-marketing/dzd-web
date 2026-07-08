const axios = require('axios');
const cheerio = require('cheerio');

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

async function checkReactValidation(url) {
    try {
        const response = await axios.get(url, {
            headers: { 'User-Agent': USER_AGENT },
            timeout: 10000
        });

        const $ = cheerio.load(response.data);
        const description = $('meta[name="description"]').attr('content') || 
                            $('.channel-description-text').text() || 
                            '';

        return /react/i.test(description);
    } catch (error) {
        console.error("Validation Error:", error.message);
        return false;
    }
}

module.exports = { checkReactValidation };
